# UI libs by Alvaro Marinho

UI libraries published on npm, in two families. Demo with every example: https://libs.alvaromarinho.com.br/

## `@alvaromarinho/ui-*` (current)

Plain TypeScript and CSS on top of native HTML (`<dialog>`, popover, `<details>`). No framework and no dependencies, so they work in Angular or any other project. New features go here.

| Package | npm | Description |
|---------|-----|-------------|
| [@alvaromarinho/ui-core](https://github.com/alvaromarinho/libs/tree/master/projects/ui-core) | [![npm](https://img.shields.io/npm/v/@alvaromarinho/ui-core.svg)](https://www.npmjs.com/package/@alvaromarinho/ui-core) | Toast, dialog (drawer, sheet, menu), table, pagination, calendar grid, calendar with events, week grid, date picker, input mask and combobox, plus a neutral stylesheet. One entry point per piece |
| [@alvaromarinho/ui-bootstrap](https://github.com/alvaromarinho/libs/tree/master/projects/ui-bootstrap) | [![npm](https://img.shields.io/npm/v/@alvaromarinho/ui-bootstrap.svg)](https://www.npmjs.com/package/@alvaromarinho/ui-bootstrap) | Bootstrap 5.3 skin for ui-core, CSS only |

```bash
npm install @alvaromarinho/ui-core
npm install @alvaromarinho/ui-bootstrap   # only in Bootstrap projects
```

## Angular libraries (`ng-*`, maintenance)

Frozen: only bug and security fixes. For new projects, use `ui-core`.

### Angular only

| Library | npm | Description |
|---------|-----|-------------|
| [ng-generate-table](https://github.com/alvaromarinho/libs/tree/master/projects/ng-generate-table) | [![npm](https://badge.fury.io/js/ng-generate-table.svg)](https://www.npmjs.com/package/ng-generate-table) | Dynamic table generator with pipes, templates, sort and mobile card view |
| [ng-collapse](https://github.com/alvaromarinho/libs/tree/master/projects/ng-collapse) | [![npm](https://badge.fury.io/js/ng-collapse.svg)](https://www.npmjs.com/package/ng-collapse) | Smooth collapse/expand component with configurable transition duration |
| [ng-dd-file](https://github.com/alvaromarinho/libs/tree/master/projects/ng-dd-file) | [![npm](https://badge.fury.io/js/ng-dd-file.svg)](https://www.npmjs.com/package/ng-dd-file) | Drag and drop file upload with validation and image preview |
| [ng-month-year-picker](https://github.com/alvaromarinho/libs/tree/master/projects/ng-month-year-picker) | [![npm](https://badge.fury.io/js/ng-month-year-picker.svg)](https://www.npmjs.com/package/ng-month-year-picker) | Month/year picker dropdown, themeable via CSS custom properties |

### Angular + Bootstrap 5

| Library | npm | Description |
|---------|-----|-------------|
| [ng-bs-calendar](https://github.com/alvaromarinho/libs/tree/master/projects/ng-bs-calendar) | [![npm](https://badge.fury.io/js/ng-bs-calendar.svg)](https://www.npmjs.com/package/ng-bs-calendar) | Weekly calendar with scheduling, event colors and Luxon |
| [ng-bs-modal-service](https://github.com/alvaromarinho/libs/tree/master/projects/ng-bs-modal-service) | [![npm](https://badge.fury.io/js/ng-bs-modal-service.svg)](https://www.npmjs.com/package/ng-bs-modal-service) | Modal service with queue, carousel and popover positioning |
| [ng-bs-pagination](https://github.com/alvaromarinho/libs/tree/master/projects/ng-bs-pagination) | [![npm](https://badge.fury.io/js/ng-bs-pagination.svg)](https://www.npmjs.com/package/ng-bs-pagination) | Configurable pagination component with split/center/stacked layouts |
| [ng-bs-toast-service](https://github.com/alvaromarinho/libs/tree/master/projects/ng-bs-toast-service) | [![npm](https://badge.fury.io/js/ng-bs-toast-service.svg)](https://www.npmjs.com/package/ng-bs-toast-service) | Toast notification service with Bootstrap Icons |

## Compatibility

The `ng-*` libraries 2.x support **Angular 18–22** and are available as **standalone components** or **NgModules**; Angular 14 to 17 stay on 1.x. `ui-core` does not depend on a framework; it targets browsers with Baseline Widely features, iOS 17.0 and later.

## Development

### Run demo app
```bash
npm start
```
Serves the `test-libs` playground app (with examples for every library) on `http://localhost:4200`.

### Build all libraries
```bash
npm run build:all
```
Runs `scripts/build-all.sh`, building every library plus `test-libs`. The libraries are found by `scripts/libs.sh`, so a new one needs no script change:
- Angular library: a project with `"projectType": "library"` in `angular.json` (`ng build`, output in `dist/<project>`).
- Plain npm package: `projects/<dir>/package.json` outside `angular.json` and without `"private": true`, like `ui-core` and `ui-bootstrap`. Its own `build`, `test` and `e2e` scripts run when present, and it is published from its own folder.

### Build individually
```bash
ng build <library-name>                 # Angular library
cd projects/ui-core && npm run build     # plain npm package
```

### Watch mode

```bash
npm run watch -- <library-name>
```

### Run all unit tests
```bash
npm run test:all
```
Runs `scripts/test-all.sh` for every library whose local version is not on npm yet: `ng test <library> --watch=false` for an Angular library, the package's `test` and `e2e` scripts for a plain npm package.

## Publishing to npm

### Before publishing
- Update version in `package.json`
- Build the library (see above)

### Publish a single library
```bash
cd dist/<library-name>      # Angular library
cd projects/ui-core         # plain npm package, published from its own folder
npm publish
```

### Publish all libraries
```bash
npm run publish:all
```
Runs `scripts/publish-all.sh`. A library is published when its local version was never published and is above the npm `latest`; an equal version is skipped, a lower one is skipped with a warning (the branch is behind npm). It refuses a library with uncommitted changes, lists what it will publish, runs every test first and only then builds and publishes. `bash scripts/publish-all.sh --dry-run` does the same without sending to npm.

## License

MIT © [Alvaro Marinho](https://github.com/alvaromarinho)