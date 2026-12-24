# BioMedCloud frontend

The website of BioMedCloud, a cloud computing platform for biomedical image analysis. It is built with React, [Umi](https://umijs.org/) and [Ant Design Pro](https://pro.ant.design/). See [BioMedCloud](https://github.com/BioMedCloud) for an overview of all components.

## Installation

Prerequisite: nvm (Node Version Manager) installed.

Install required version of node (as specified in the `.nvmrc` file):

```shell
nvm install
```

Use required version of node:

```shell
nvm use
```

Install dependencies:

```shell
npm install
```

## NPM Scripts

The following are some NPM scripts that are frequently used.

### Run the project

- Run the project with API mocking enabled:

  ```shell
  npm start
  ```

  The localizations shown for succeeded tasks are simulated, not experimental data. `npm run generate-mock-data` recreates `public/mock/coordinates.csv`.

- Run the project with API mocking disabled, when the actual backend is running:

  ```shell
  npm run dev
  ```

## Environment variables

None of them is required.

| Variable | Default | Description |
| --- | --- | --- |
| `API_PROXY_TARGET` | `http://localhost:8090` | Backend that `/api/` is forwarded to by `npm run dev`, `npm start` and `npm run preview`. |
| `PORT` | | Port used by `npm run start:zeabur`. |
| `TEST_USER_PASSWORD` | `mock-password` | Password accepted by the mock API and used by the end-to-end tests. |

## Deployment

Build the static files into `dist`:

```shell
npm run build
```

Serve `dist` over HTTPS, answer unknown paths with `index.html`, and forward `/api/` of the same host to the backend. For example, with nginx:

```nginx
location / {
  root /path/to/dist;
  try_files $uri /index.html;
}
location /api/ {
  proxy_pass http://127.0.0.1:8090;
}
```

The Google and GitHub logins use cookies of this host, so their callbacks must also go through it. See the README of [`BioMedCloud-backend`](https://github.com/BioMedCloud/BioMedCloud-backend).

Deploy matching versions of the backend and frontend together.

## Localization viewer

`/tasks/:id/visualization` shows `coordinates.csv` of a succeeded task in 2D or 3D. The code is in `src/pages/TaskVisualization`.

The browser downloads the file from S3 with a presigned link, so the CORS configuration of the output bucket (`BUCKET` in the settings of [`BioMedCloud-backend`](https://github.com/BioMedCloud/BioMedCloud-backend)) must allow `GET` from the origin of this site:

```json
{
  "AllowedOrigins": ["https://cloud.nanorescloud.com", "http://localhost:8000"],
  "AllowedMethods": ["GET"],
  "AllowedHeaders": ["*"],
  "ExposeHeaders": ["Content-Length"],
  "MaxAgeSeconds": 3000
}
```

Run its unit tests:

```shell
npx jest --config jsdom.jest.config.ts src/pages/TaskVisualization
```

## License

Licensed under the [Apache License 2.0](LICENSE). It contains code of Ant Design Pro, see [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
