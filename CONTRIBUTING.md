# Contributing to Community Portal

Whether you're fixing a typo, improving animations, updating event/team data, or building a new feature, your contributions are welcome.

## Getting Started

1. **Fork** the repository and clone your fork locally:

   ```bash
   git clone https://github.com/<your-username>/vCloudOps.git
   cd vCloudOps
   ```

2. **Install dependencies:**

   ```bash
   npm install
   ```

3. **Start the development server:**

   ```bash
   npm run dev
   ```

## Workflow

1. Create a new branch from `main` for your change:

   ```bash
   git checkout -b feat/your-feature-name
   ```

   Use a clear prefix such as `feat/`, `fix/`, `docs/`, `style/`, or `refactor/`.

2. Make your changes and keep commits focused and readable. We follow [Conventional Commits](https://www.conventionalcommits.org/):

   - `feat(ui): add hover state to event cards`
   - `fix(navbar): resolve mobile drawer alignment`
   - `docs: update local setup instructions`

3. **Run checks before opening a PR:**

   ```bash
   npm run lint
   npm run roster:check   # Required if you modified team/roster data or assets
   npm run build
   ```

4. Push your branch and open a **Pull Request** against `main`.

## Pull Request Guidelines

- Briefly describe **what** changed and **why**.
- Link any related issue (e.g., `Closes #12`).
- Attach **screenshots or a short screen recording** for UI or animation changes (desktop and mobile if applicable).
- Make sure `npm run lint` and `npm run build` pass with no errors.
- Avoid committing unrelated changes, build artifacts, or secrets.

## Reporting Bugs & Suggesting Features

Open an issue on [GitHub Issues](https://github.com/AWS-SBG-VITP/vCloudOps/issues) with:
- A clear title and short description
- Steps to reproduce (for bugs), along with browser/device details
- Screenshots if relevant
