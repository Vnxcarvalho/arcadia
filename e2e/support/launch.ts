import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = fileURLToPath(new URL('../..', import.meta.url))

function realBinaryPath(): string {
  const name = process.platform === 'win32' ? 'alethe.exe' : 'alethe'
  // target-e2e, not target/: an isolated build that never shares the binary or the
  // build lock with the owner's interactive `tauri dev` session (see
  // CARGO_TARGET_DIR in the `test:e2e:build` script in package.json).
  return join(ROOT, 'src-tauri', 'target-e2e', 'debug', name)
}

/**
 * Isolates the data dir in a temporary folder, to guarantee ZERO contact with the
 * owner's real profile (`%LOCALAPPDATA%\Alethe` on Windows, `~/.local/share`
 * on Linux, etc.).
 *
 * Two things keep a run apart, and both are needed:
 * - `ALETHE_APP_DATA_DIR` moves the data root (profiles, registry, logs). `root_data_dir` in
 *   `src-tauri/src/paths.rs` reads it in debug builds. `APPDATA`/`LOCALAPPDATA` cannot do this on
 *   Windows: Tauri asks the OS for the folder and ignores both variables.
 * - `src-tauri/tauri.e2e.json`, used by `test:e2e:build`, gives the binary its own identifier. With
 *   the installed app's identifier, the single-instance plugin would hand the run over to an app
 *   that is already open, and the webview storage would be shared with it.
 *
 * The real binary is pointed to directly in `application` (never a
 * `.cmd`/`.sh` wrapper): `@wdio/tauri-service` spawns with `child_process.spawn(path,
 * args, {...})` without `shell: true` (confirmed by reading the package) — on Windows,
 * spawning a `.cmd` without a shell fails with `EINVAL` (it's not a native executable
 * for `CreateProcess`), so a batch wrapper broke E2E on purpose.
 * The isolation environment variables go through
 * `wdio:tauriServiceOptions.env` (an option documented by the library itself, which
 * arrives intact at the final spawn — `mergeOptions` does a simple spread, with no
 * whitelist), not through a wrapper.
 */
export function prepareIsolatedLaunch(dataDir = mkdtempSync(join(tmpdir(), 'alethe-e2e-'))): {
  applicationPath: string
  dataDir: string
  env: Record<string, string>
  cleanup: () => void
} {
  const env: Record<string, string> = {
    ALETHE_E2E: '1',
    ALETHE_APP_DATA_DIR: dataDir,
    ...(process.platform === 'win32'
      ? { APPDATA: dataDir, LOCALAPPDATA: dataDir }
      : { HOME: dataDir, XDG_DATA_HOME: join(dataDir, '.local', 'share') }),
  }

  return {
    applicationPath: realBinaryPath(),
    dataDir,
    env,
    cleanup: () => {
      // Only deletes the temporary folder. Killing the process is the
      // @wdio/tauri-service's responsibility (it owns the lifecycle of the app it
      // spawned itself) — a pkill by name/path here would risk hitting the
      // owner's interactive `tauri dev` `target/debug/alethe`, which uses the
      // SAME binary. Never worth that risk just for test cleanup.
      rmSync(dataDir, { recursive: true, force: true })
    },
  }
}
