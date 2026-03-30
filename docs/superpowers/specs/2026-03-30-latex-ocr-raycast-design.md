# LaTeX OCR Raycast Extension Design

## Summary

Build a Raycast extension that lets the user trigger a screenshot capture from a keyboard shortcut, send the captured image to a self-hosted LaTeX OCR server, and immediately copy the recognized LaTeX to the clipboard.

The first version is intentionally narrow:

- One primary Raycast command
- Remote server deployment on Docker
- Shared API token authentication
- Immediate clipboard copy on success
- Toast-only failure handling

The extension should be structured so the client can talk to the upstream `pix2tex` API now and switch to a custom wrapper later without rewriting command logic.

## Goals

- Capture an equation screenshot from Raycast with a shortcut-driven command
- Upload the screenshot to a remote OCR server
- Copy the recognized LaTeX to the clipboard with minimal user friction
- Keep the client thin and maintainable
- Preserve flexibility to replace the upstream API behind an internal client abstraction

## Non-Goals

- Editing or previewing OCR results inside Raycast in v1
- Retry workflows, OCR history, or saved captures
- Multi-image batching
- Model management from inside Raycast
- A custom inference API in v1

## Architecture

### Components

1. Raycast extension
2. Reverse proxy with token enforcement
3. Dockerized LaTeX OCR model server

### Responsibility Split

The Raycast extension owns user interaction, screenshot capture, request validation, upload, clipboard copy, and toast feedback.

The remote deployment owns model startup, inference, and request admission. For v1, the deployment uses the upstream LaTeX-OCR API endpoint shape. A reverse proxy sits in front of the model container and validates a shared API token before forwarding requests to the model service.

### Client Abstraction

The extension should define an internal OCR client interface with a method equivalent to:

`recognizeEquation(image: ArrayBuffer | Blob): Promise<string>`

The command calls this interface rather than constructing HTTP requests directly. The initial implementation targets the upstream `pix2tex` prediction endpoint. A future implementation can point to a custom wrapper with the same command-facing contract.

## Command Design

### Primary Command

The extension exposes one command intended to be assigned a global or Raycast shortcut. Its behavior is:

1. Start screenshot capture through Raycast
2. Receive the resulting image
3. Validate configuration before upload
4. Send the image to the OCR service as multipart form data
5. Read the returned LaTeX string
6. Copy the string to the clipboard
7. Show a success toast

### Success Behavior

On success, the command copies the OCR result directly to the clipboard and shows a short success toast. No result screen is opened in v1.

### Failure Behavior

On error, timeout, invalid configuration, or non-success server response, the command shows a concise failure toast and exits. No retry screen, stored capture, or diagnostics view is included in v1.

## Configuration

The extension should expose Raycast preferences for:

- `serverBaseUrl`
- `apiToken`
- `requestTimeoutMs`

### Validation Rules

- `serverBaseUrl` must be a valid absolute HTTP or HTTPS URL
- `apiToken` must be present
- `requestTimeoutMs` should default to a reasonable value and reject invalid numeric input

Configuration errors should be surfaced before upload begins.

## API Contract

### Initial Transport Target

The first implementation should call the upstream `pix2tex` endpoint:

- Method: `POST`
- Path: `/predict/`
- Body: multipart form data with image file field `file`
- Response: plain text LaTeX string

### Authentication

The extension sends the configured shared token as `Authorization: Bearer <token>`. The reverse proxy is responsible for validating that header before forwarding the request to the model service.

### Timeouts and Errors

The client should treat the following as failures:

- Request timeout
- Network error
- 401 or 403 authentication failure
- 5xx upstream/server failure
- Empty or malformed OCR response

The user-facing message should stay brief while internal code preserves enough structure to distinguish misconfiguration from server issues.

## Deployment Assumptions

v1 assumes the model is deployed remotely using Docker on a VPS controlled by the user.

The deployment should include:

- A container running the upstream LaTeX-OCR API
- Port exposure only through a reverse proxy
- Shared token validation at the proxy layer
- A stable public or private base URL reachable by the Raycast client

This design intentionally does not bind the project to a specific VPS vendor, proxy product, or infrastructure automation tool.

## Security

The API token is stored in Raycast preferences and sent with each OCR request.

For v1:

- Use HTTPS whenever the server is internet-accessible
- Reject requests without a configured token
- Keep the upstream model service off the public internet when possible

Later phases can move token validation into a custom wrapper and add rotation, audit logging, or rate limiting.

## Error Handling

The command should distinguish these internal failure categories:

- Invalid client configuration
- Screenshot capture failure or cancellation
- Upload/request failure
- Authentication failure
- OCR service failure
- Invalid OCR response

In v1, all of these map to short toasts, but the internal categorization matters for testing and future UX improvements.

## Testing Strategy

### Unit Tests

Add tests for:

- Preference validation
- OCR client request construction
- OCR client response parsing
- Failure mapping from transport errors to command-level error states

### Integration-Level Tests

Use mocked fetch responses to verify:

- Successful upload copies LaTeX to clipboard
- Auth failures show the expected failure path
- Timeout and server error paths stop cleanly

### Out of Scope for Automated Tests in v1

- Real end-to-end inference against a live remote server
- Screenshot capture behavior across macOS environments

These can be covered with manual verification during implementation.

## Implementation Boundaries

The initial implementation should stay small:

- One command
- One OCR client abstraction
- One upstream `pix2tex` transport implementation
- One shared configuration layer

Do not add result history, preview views, inline editing, or custom backend code unless the implementation exposes a concrete blocker that requires it.

## Open Decisions Resolved in This Spec

- Hosting model remotely: yes
- Deployment assumption: Docker on a VPS
- Clipboard behavior: copy immediately on success
- Input flow: Raycast screenshot capture first
- API strategy: structure for future wrapper, but start against upstream endpoint
- v1 fallback: failure toast only
- Authentication: shared API token

## Recommended Next Step

The next step is to write an implementation plan that scaffolds the Raycast extension project, defines the command and preferences, adds the OCR client abstraction, and covers verification with mocked network tests.
