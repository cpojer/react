'use strict';

const {promisify} = require('util');
const execFile = promisify(require('child_process').execFile);
const rimraf = promisify(require('rimraf'));
const ncp = require('ncp').ncp;
const {existsSync} = require('fs');
const {join} = require('path');

const reactUrl = 'https://github.com/react/react.git';

function asyncCopyTo(from, to) {
  return new Promise(_resolve => {
    ncp(from, to, error => {
      if (error) {
        console.error(error);
        process.exit(1);
      }
      _resolve();
    });
  });
}

function getDefaultReactPath() {
  return join(__dirname, 'remote-repo');
}

async function buildBenchmark(reactPath = getDefaultReactPath(), benchmark) {
  // get the build.js from the benchmark directory and execute it
  await require(join(__dirname, 'benchmarks', benchmark, 'build.js'))(
    reactPath,
    asyncCopyTo
  );
}

async function getMergeBaseFromLocalGitRepo(localRepo) {
  const {stdout} = await execFile('git', ['merge-base', 'HEAD', 'main'], {
    cwd: localRepo,
  });
  return stdout.trim();
}

async function buildBenchmarkBundlesFromGitRepo(
  commitId,
  skipBuild,
  url = reactUrl,
  clean
) {
  if (skipBuild) {
    return;
  }

  const cwd = getDefaultReactPath();
  if (clean) {
    await rimraf(cwd);
  }
  if (existsSync(cwd)) {
    await execFile('git', ['fetch', 'origin'], {cwd});
  } else {
    await execFile('git', ['clone', '--', url, cwd]);
  }

  const revision = !commitId || commitId === 'main' ? 'origin/main' : commitId;
  await execFile('git', ['switch', '--detach', '--', revision], {cwd});
  await buildReactBundles(cwd);
}

async function buildReactBundles(reactPath = getDefaultReactPath(), skipBuild) {
  if (!skipBuild) {
    const options = {cwd: reactPath};
    await execFile('pnpm', ['install', '--frozen-lockfile'], options);
    await execFile(
      'pnpm',
      ['build', 'react/index,react-dom/index', '--type=UMD_PROD'],
      options
    );
  }
}

// if run directly via CLI
if (require.main === module) {
  buildBenchmarkBundlesFromGitRepo();
}

module.exports = {
  buildReactBundles,
  buildBenchmark,
  buildBenchmarkBundlesFromGitRepo,
  getMergeBaseFromLocalGitRepo,
};
