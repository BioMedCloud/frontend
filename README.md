# BioMedCloud frontend

The website of BioMedCloud, a cloud computing platform for biomedical image analysis. It is built with React, [Umi](https://umijs.org/) and [Ant Design Pro](https://pro.ant.design/). See [BioMedCloud](https://github.com/BioMedCloud) for an overview of all components.

## Setup

Requires nvm.

```shell
nvm install   # install the Node version in .nvmrc
nvm use
npm install
```

## Run

| Command | Description |
| --- | --- |
| `npm start` | Run with a mock API. The localizations of succeeded tasks are simulated, not experimental data. `npm run generate-mock-data` recreates `public/mock/coordinates.csv`. |
| `npm run dev` | Run against the real backend, which must be running. |

## Environment variables

All are optional.

| Variable | Default | Description |
| --- | --- | --- |
| `API_PROXY_TARGET` | `http://localhost:8090` | Backend that `/api/` is forwarded to by `npm run dev`, `npm start` and `npm run preview`. |
| `PORT` |  | Port used by `npm run start:zeabur`. |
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

The Google and GitHub logins use cookies of this host, so their callbacks must also go through it. See the README of [`backend`](https://github.com/BioMedCloud/backend).

Deploy matching versions of the backend and frontend together.

## Localization viewer

`/tasks/:id/visualization` shows `coordinates.csv` of a succeeded task in 2D or 3D. The code is in `src/pages/TaskVisualization`.

The browser downloads the file from S3 with a presigned link, so the CORS configuration of the output bucket (`BUCKET` in the settings of [`backend`](https://github.com/BioMedCloud/backend)) must allow `GET` from the origin of this site:

```json
{
  "AllowedOrigins": ["https://cloud.biomedcloud.com", "http://localhost:8000"],
  "AllowedMethods": ["GET"],
  "AllowedHeaders": ["*"],
  "ExposeHeaders": ["Content-Length"],
  "MaxAgeSeconds": 3000
}
```

Run the unit tests:

```shell
npx jest --config jsdom.jest.config.ts src
```

## Grading results

`/tasks/:id/grading` shows the result of an algorithm that gives each image one class, such as ResNet-50. The code is in `src/pages/TaskGrading`. It reads these files of the output:

| File | Content |
| --- | --- |
| `predictions.csv` | Class and probabilities of each image. Required. |
| `metrics.json` | Metrics and confusion matrix. Only written if the input has labels. |
| `gradcam.png` | Heat maps of a sample of the images on one sheet. The page cuts the sheet into its pictures and assigns them to the images with the sampling rule of the algorithm, so change `lib/heatmaps.ts` if `save_gradcam` changes. |
| `unreadable_images.csv` | Images without a result. Only written if there are any. |

It needs the same CORS configuration as the localization viewer. To use the page for another algorithm, set `resultPage` to `grading` in `src/pages/algorithms.json`.

## Segmentation results

`/tasks/:id/segmentation` shows the result of an algorithm that outlines an organ in CT images, such as `spleen_seg`. The code is in `src/pages/TaskSegmentation`. It reads `segmentation_results.csv`, which is required, and `preview_image.png`. The masks are in `output.zip`.

## License

Licensed under the [Apache License 2.0](LICENSE). It contains code of Ant Design Pro, see [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
