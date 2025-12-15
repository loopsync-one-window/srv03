# Vision-X Backend

## Setup

1. Install dependencies:

```bash
npm install
```

2. Set environment variables by copying `.env.example` to `.env` and filling values.

3. Run in development:

```bash
npm run dev
```

## Endpoints

- `GET /visionx/health`
- `POST /visionx/agent` with body `{ goal, page }`

## Testing

Use curl or Postman:

```bash
curl http://localhost:9000/visionx/health

curl -X POST http://localhost:9000/visionx/agent \
  -H "Content-Type: application/json" \
  -d '{"goal":"Find login","page":{"url":"https://example.com","title":"Example","viewport":{"width":1200,"height":800},"scroll":{"x":0,"y":0},"headings":[],"images":[],"links":[],"buttons":[],"inputs":[],"forms":[],"interactiveElements":[],"rawTextBlocks":[]}}'
```

The Vision-X extension should call `POST /visionx/agent` with `{ goal, page }`.
