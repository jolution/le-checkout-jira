import { spawnSync } from 'node:child_process';
import { rmSync, watch } from 'node:fs';

function rebuild() {
  for (const directory of ['dist/components', 'dist/icons']) {
    rmSync(directory, { force: true, recursive: true });
  }
  const result = spawnSync('npm', ['run', 'build'], { stdio: 'inherit' });
  if (result.error) {
    throw result.error;
  }
  if (result.status !== 0) {
    console.error('Build failed; watching for the next change.');
  }
}

let timer;
function scheduleBuild() {
  clearTimeout(timer);
  timer = setTimeout(rebuild, 150);
}

watch('components', { recursive: true }, scheduleBuild);
watch('public/icons', { recursive: true }, scheduleBuild);
watch('.', (_, filename) => {
  if (filename === 'manifest.json') {
    scheduleBuild();
  }
});

rebuild();
