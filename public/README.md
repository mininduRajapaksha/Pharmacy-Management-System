# Shared UI Components

A shared reusable UI component library for all management system projects.

## Technology Stack

- React.js
- Vite
- JavaScript
- Tailwind CSS v4

## Getting Started

Install frontend dependencies and start the Vite server:

```bash
cd public
npm ci
npm run dev
```

The frontend uses `/api/v1` by default. Start the backend on port `5000` as
described in `backend/README.md`; Vite proxies API requests to it. Configure
`VITE_API_BASE_URL` in `public/.env.local` if the API is hosted elsewhere.

## Component Development

All reusable components must be placed inside:

`src/components/common/`

Common components must:

- Follow the approved company design guidelines.
- Use Tailwind CSS for styling.
- Accept dynamic content and functionality through props.
- Support responsive layouts where applicable.
- Avoid project-specific business logic.
- Use PascalCase for component file names.

## Git Workflow

- Create a separate feature branch for assigned components.
- Develop and test components locally.
- Push changes to the feature branch.
- Create a pull request targeting the main branch.
- Avoid pushing directly to main during component development.