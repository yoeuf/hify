// Cross-platform "free this TCP port" helper used by the `predev` script.
//
// Replaces the `kill-port` package, which hangs indefinitely on some Linux
// setups (including Arch) and left Tauri stuck "Waiting for your frontend dev
// server to start...". This implementation shells out to platform-native tools
// with a hard timeout and always exits, so it can never block `npm run dev`.

import { execSync } from 'node:child_process'

const port = process.argv[2]

if (!port || !/^\d+$/.test(port)) {
  console.error(`free-port: invalid or missing port "${port ?? ''}"`)
  process.exit(0) // never block the dev pipeline
}

const isWindows = process.platform === 'win32'

/** Run a command, returning stdout or '' (never throws, hard timeout). */
function run(cmd) {
  try {
    return execSync(cmd, { stdio: ['ignore', 'pipe', 'ignore'], timeout: 5000 }).toString()
  } catch {
    return ''
  }
}

function pidsFromPort() {
  if (isWindows) {
    // netstat lists "  TCP  0.0.0.0:5174  ...  LISTENING  <pid>"
    const out = run(`netstat -ano -p tcp`)
    const pids = new Set()
    for (const line of out.split(/\r?\n/)) {
      if (line.includes('LISTENING') && /[:.]\b/.test(line) && line.includes(`:${port} `)) {
        const pid = line.trim().split(/\s+/).pop()
        if (pid && /^\d+$/.test(pid)) pids.add(pid)
      }
    }
    return [...pids]
  }

  // Linux / macOS: prefer lsof, fall back to fuser.
  let out = run(`lsof -ti tcp:${port} -sTCP:LISTEN`)
  if (!out.trim()) out = run(`fuser ${port}/tcp 2>/dev/null`)
  return out
    .split(/\s+/)
    .map((p) => p.trim())
    .filter((p) => /^\d+$/.test(p))
}

const pids = pidsFromPort()

if (pids.length === 0) {
  console.log(`free-port: nothing listening on ${port}`)
  process.exit(0)
}

for (const pid of pids) {
  if (isWindows) {
    run(`taskkill /F /PID ${pid}`)
  } else {
    run(`kill -9 ${pid}`)
  }
  console.log(`free-port: killed process ${pid} on port ${port}`)
}

process.exit(0)
