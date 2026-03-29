/** @jsxImportSource @opentui/solid */
import { createSignal, onCleanup } from 'solid-js';
import type { TuiPlugin, TuiPluginModule } from '@opencode-ai/plugin/tui';

function readLatestState(
  sessionDir: string,
): { phase: string; workflow: string } | null {
  try {
    const fs = require('fs');
    const path = require('path');
    const vibeDir = path.join(sessionDir, '.vibe', 'conversations');
    const dirs = fs.readdirSync(vibeDir);
    let latest: { mtime: number; file: string } | null = null;
    for (const dir of dirs) {
      const file = path.join(vibeDir, dir, 'state.json');
      try {
        const stat = fs.statSync(file);
        if (!latest || stat.mtimeMs > latest.mtime)
          latest = { mtime: stat.mtimeMs, file };
      } catch {}
    }
    if (!latest) return null;
    const state = JSON.parse(fs.readFileSync(latest.file, 'utf8'));
    if (!state.currentPhase && !state.workflowName) return null;
    return {
      phase: state.currentPhase ?? '—',
      workflow: state.workflowName ?? '—',
    };
  } catch {
    return null;
  }
}

const tui: TuiPlugin = async (api) => {
  api.slots.register({
    order: 5,
    slots: {
      sidebar_content(ctx, props) {
        const theme = () => api.theme.current;
        const [state, setState] = createSignal<{
          phase: string;
          workflow: string;
        } | null>(null);

        const offPart = api.event.on('message.part.updated', (e) => {
          const ev = e as any;
          const part = ev.properties?.part;
          if (!part) return;
          if (part.sessionID !== props.session_id) return;
          if (part.type !== 'tool') return;
          if (!part.tool?.startsWith('workflows_')) return;
          const dir = api.state.path.directory;
          if (!dir) return;
          setState(readLatestState(dir));
        });
        onCleanup(offPart);

        return (
          <box flexDirection="column" visible={!!state()}>
            <text fg={theme().text}>
              <b>Workflow</b>
            </text>
            <text fg={theme().textMuted}>
              {state()?.workflow}:{' '}
              <span style={{ fg: theme().text }}>{state()?.phase}</span>
            </text>
          </box>
        );
      },
    },
  });
};

const plugin: TuiPluginModule & { id: string } = { id: 'workflows-phase', tui };

export default plugin;
