# Tildes for Everything

[![License](https://img.shields.io/badge/license-ISC-blue.svg)](LICENSE.md)

Tildes for Everything is an implementation of the Everything API guidelines for the Tildes site. It allows you to connect to Tildes through the Everything middleware, providing a unified interface for making requests.

## Features

- Seamless integration with Tildes site
- Consolidated API access through the Everything middleware
- Streamlined request handling

## Getting Started

To get started with Tildes for Everything, follow these steps:

1. Clone the repository: `git clone https://github.com/everything-gripe/tildes-for-everything.git`
2. Install the required dependencies: `npm install`
3. Start the development server: `npm run start:dev`
4. Access Tildes through the Everything middleware by constructing the request URL in the format: `https://everything.gripe/user/localhost:3000:<username>`

## Configuration

| Variable | Description |
| --- | --- |
| `TILDES_API_BASE` | Origin for Tildes beta JSON API (default: `https://tildes.z.gripe`). Paths are requested under `/api/beta/...`. |
| `VERCEL_AUTOMATION_BYPASS_SECRET` | Sent as `x-vercel-protection-bypass` only when calling `*.gripe` or `*.vercel.app` upstream hosts. |
| `EVERYTHING_SERVICE_ORIGIN` | Public base URL used in self-post links (defaults to `https://tildes.z.gripe` or `VERCEL_URL`). |

The adapter targets the [Tildes beta OpenAPI schema](https://gitlab.com/tildes/tildes/-/blob/develop-1.102/tildes/openapi_beta.yaml) (`/api/beta/topics`, `/api/beta/topic/{id}`, `/api/beta/user/...`).

## Contributing

Contributions are welcome! If you would like to contribute to Tildes for Everything, please follow the guidelines outlined in [CONTRIBUTING.md](CONTRIBUTING.md).

## License

Tildes for Everything is licensed under the [ISC License](LICENSE.md).
