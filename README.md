# HubSpot UI Card Example - Deal Webhook Sender

A complete example demonstrating how to build a HubSpot UI extension card that:

- Displays a custom card on Deal records
- Fetches associated CRM data (contacts linked to a deal)
- Sends data to your own backend via `hubspot.fetch()`
- Uses a local proxy for development

## Features

- **UI Card**: React-based card component using `@hubspot/ui-extensions`
- **CRM Data Access**: Uses `useAssociations` hook to fetch associated contacts
- **Backend Integration**: Sends deal and contact data to an external webhook/API
- **Local Development**: Proxy configuration for testing with a local backend

## Project Structure

```
├── hsproject.json                    # Project configuration
├── src/
│   └── app/
│       ├── app-hsmeta.json           # App metadata and permissions
│       ├── local.json                # Local proxy configuration
│       └── cards/
│           ├── DealWebhookCard.tsx   # Main card component
│           ├── DealWebhookCard-hsmeta.json  # Card metadata
│           └── package.json          # Dependencies
```

## Prerequisites

- [Node.js](https://nodejs.org/) (v18+)
- [HubSpot CLI](https://developers.hubspot.com/docs/platform/cli-reference)
- A HubSpot developer account

## Getting Started

### 1. Install HubSpot CLI

```bash
npm install -g @hubspot/cli
```

### 2. Authenticate with HubSpot

```bash
hs init
# or
hs account auth
```

### 3. Install Dependencies

```bash
cd src/app/cards
npm install
```

### 4. Configure Your Backend URL

Edit `src/app/app-hsmeta.json` and add your backend URL to `permittedUrls.fetch`:

```json
{
  "permittedUrls": {
    "fetch": [
      "https://api.hubapi.com",
      "https://your-backend.com"
    ]
  }
}
```

### 5. Update the Webhook URL in the Card

Edit `src/app/cards/DealWebhookCard.tsx`:

```typescript
const WEBHOOK_URL = 'https://your-backend.com/webhook';
```

### 6. Upload to HubSpot

```bash
hs project upload
```

### 7. Deploy

```bash
hs project deploy
```

## Local Development

### Start the Development Server

```bash
hs project dev
```

This enables hot-reload for UI changes. The card will show a "Developing locally" tag.

### Proxy Requests to Local Backend

During development, you can route API calls to a local backend using `local.json`:

**src/app/local.json:**
```json
{
  "proxy": {
    "https://your-backend.com": "http://localhost:5000"
  }
}
```

When `hs project dev` is running, requests to `https://your-backend.com` will be proxied to `http://localhost:5000`.

> **Note**: The proxy key must be a valid HTTPS URL. Path-based routing is not supported.

### Example Local Backend (Python/Flask)

```python
from flask import Flask, request, jsonify

app = Flask(__name__)

@app.route('/webhook', methods=['POST'])
def webhook():
    data = request.json
    print(f"Received: {data}")
    return jsonify({"status": "ok"})

if __name__ == '__main__':
    app.run(port=5000)
```

## Key Concepts

### Fetching Associated CRM Data

The `useAssociations` hook fetches related objects:

```typescript
import { useAssociations } from '@hubspot/ui-extensions/crm';

const { results, isLoading, error } = useAssociations({
  toObjectType: 'contacts',
  properties: ['firstname', 'lastname', 'email'],
});
```

### Making HTTP Requests

Use `hubspot.fetch()` instead of `window.fetch()`:

```typescript
import { hubspot } from '@hubspot/ui-extensions';

await hubspot.fetch('https://your-backend.com/api', {
  method: 'POST',
  body: JSON.stringify(payload),
});
```

**Important**:
- URLs must be fully qualified HTTPS URLs (no relative paths)
- All URLs must be whitelisted in `permittedUrls.fetch`

## Production Security: Request Validation

**IMPORTANT**: In production, you MUST validate that requests to your backend actually come from HubSpot.

HubSpot signs all requests with your app's client secret. Your backend must verify this signature to prevent unauthorized access.

### How It Works

1. HubSpot includes an `X-HubSpot-Signature` header with each request
2. The signature is an HMAC SHA-256 hash of the request body + your client secret
3. Your backend computes the expected signature and compares it

### Implementation Example (Node.js)

```javascript
const crypto = require('crypto');

function validateHubSpotSignature(req, clientSecret) {
  const signature = req.headers['x-hubspot-signature-v3'];
  const timestamp = req.headers['x-hubspot-request-timestamp'];

  // Check timestamp to prevent replay attacks (5 min window)
  const currentTime = Date.now();
  if (Math.abs(currentTime - parseInt(timestamp)) > 300000) {
    return false;
  }

  // Build the signature base string
  const method = req.method;
  const url = `https://${req.headers.host}${req.url}`;
  const body = JSON.stringify(req.body);
  const sourceString = `${method}${url}${body}${timestamp}`;

  // Compute expected signature
  const expectedSignature = crypto
    .createHmac('sha256', clientSecret)
    .update(sourceString)
    .digest('base64');

  return crypto.timingSafeEqual(
    Buffer.from(signature),
    Buffer.from(expectedSignature)
  );
}
```

### Documentation

For complete details on request validation, see:
**[HubSpot Request Validation Documentation](https://developers.hubspot.com/docs/apps/developer-platform/build-apps/authentication/request-validation)**

## Further Reading

- [HubSpot Developer Platform Overview](https://developers.hubspot.com/docs/apps/developer-platform/build-apps/overview)
- [Fetching Data in UI Extensions](https://developers.hubspot.com/docs/apps/developer-platform/add-features/ui-extensibility/fetching-data)
- [Proxying Requests to Local Backend](https://developers.hubspot.com/docs/apps/developer-platform/add-features/ui-extensibility/fetching-data#proxying-requests-to-a-locally-running-back-end)
- [UI Components Reference](https://developers.hubspot.com/docs/reference/ui-components)
- [CRM Data Hooks](https://developers.hubspot.com/docs/reference/ui-components/crm-data-components)

## License

MIT
