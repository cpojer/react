# Contributing to React

Want to contribute to React? There are a few things you need to know.  

We wrote a **[contribution guide](https://reactjs.org/docs/how-to-contribute.html)** to help you get started.

## Working in the React workspace

Use the Node version in `.nvmrc` and the pnpm version in the root
`package.json`. From the repository root, run `pnpm install --frozen-lockfile`
and then `pnpm test ReactChildren-test --runInBand` to check your setup.
Run `pnpm --filter <package-name> run <script>` for a single package.

The root workspace uses pnpm's isolated linker. Declare dependencies in the
package that imports them and put shared tooling in the root `devDependencies`.
Repeat installs skip linking and postinstall when the workspace is up to date.
Use `pnpm install --no-optimistic-repeat-install` to rerun those steps.

The main CI matrix follows `.nvmrc`.
For Node 22 and 24, pull requests run Fizz, Flight and selected DOM tests on
both stable and experimental React in development and production. Pushes to
main and release branches run the full experimental suite. Manual runs test
the full suite on both channels.

To check another version locally, switch Node versions, run
`pnpm install --frozen-lockfile`, then run
`pnpm test` and `pnpm test --prod`.

React Compiler development lives in [react/compiler](https://github.com/react/compiler).

The release scripts have a separate pnpm workspace. Install their dependencies
with `pnpm --dir scripts install --frozen-lockfile` from the repository root.

For release commands that skip packaging tests, install just the CLI with
`pnpm --dir scripts --filter react-release-script install --frozen-lockfile --ignore-scripts`.
Fixtures with a `yarn.lock` still use Yarn Classic. Run their commands from
the fixture directory.

The root workspace only permits dependency install scripts listed in
`pnpm-workspace.yaml`. When upgrading Electron, review its install script
and update the approved version so DevTools can download the binary.
