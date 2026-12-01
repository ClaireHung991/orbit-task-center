"use client";
import { useEffect, useRef, useState } from "react";
export function ProjectControls({
  project,
  sections,
  taskCount,
  sectionTaskCounts,
  command,
  error,
}: {
  project: { id: string; name: string; status: string };
  sections: { id: string; name: string }[];
  taskCount: number;
  sectionTaskCounts: Record<string, number>;
  command: (body: unknown) => Promise<boolean>;
  error: string;
}) {
  const [mode, setMode] = useState<"project" | "new-section" | string | null>(
      null,
    ),
    [busy, setBusy] = useState(false);
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (mode) ref.current?.showModal();
    else ref.current?.close();
  }, [mode]);
  const current = sections.find((s) => s.id === mode);
  async function run(body: unknown) {
    setBusy(true);
    try {
      return await command(body);
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <div className="toolbar">
        <button className="btn" onClick={() => setMode("project")}>
          ⚙ Settings
        </button>
        <details className="resource-menu">
          <summary className="btn" aria-label="Project actions">
            ⋯
          </summary>
          <div className="resource-actions">
            <button onClick={() => setMode("new-section")}>
              ＋ Add section
            </button>
            {sections.map((s) => (
              <button key={s.id} onClick={() => setMode(s.id)}>
                Edit {s.name}
              </button>
            ))}
          </div>
        </details>
      </div>
      <dialog
        ref={ref}
        className="modal"
        onCancel={() => setMode(null)}
        onClose={() => setMode(null)}
      >
        {mode && (
          <form
            key={mode}
            onSubmit={async (e) => {
              e.preventDefault();
              const name = new FormData(e.currentTarget).get("name");
              if (
                await run(
                  mode === "project"
                    ? { action: "change_project", id: project.id, name }
                    : {
                        action: "save_section",
                        project_id: project.id,
                        id: current?.id || null,
                        name,
                      },
                )
              )
                setMode(null);
            }}
          >
            <div className="modal-head">
              <h2>
                {mode === "project"
                  ? "Project settings"
                  : current
                    ? "Edit section"
                    : "New section"}
              </h2>
              <button
                type="button"
                className="modal-close"
                aria-label="Close project settings"
                onClick={() => setMode(null)}
              >
                ×
              </button>
            </div>
            <div className="modal-body">
              <label className="field">
                Name
                <input
                  name="name"
                  required
                  maxLength={160}
                  defaultValue={
                    mode === "project" ? project.name : current?.name || ""
                  }
                />
              </label>
              {mode === "project" && (
                <>
                  <p className="sub">
                    {sections.length} sections · {taskCount} tasks. Archiving
                    preserves everything.
                  </p>
                  <div className="toolbar">
                    <button
                      type="button"
                      className="btn"
                      disabled={busy}
                      onClick={async () => {
                        if (
                          await run({
                            action: "change_project",
                            id: project.id,
                            archived: project.status !== "archived",
                          })
                        )
                          setMode(null);
                      }}
                    >
                      {project.status === "archived"
                        ? "Restore project"
                        : "Archive project"}
                    </button>
                    <button
                      type="button"
                      className="btn danger"
                      disabled={busy}
                      onClick={async () => {
                        if (
                          confirm(
                            `Permanently delete this project and all ${taskCount} tasks, including completed tasks? Shared labels and resources will be preserved.`,
                          ) &&
                          (await run({
                            action: "change_project",
                            id: project.id,
                            remove: true,
                          }))
                        )
                          setMode(null);
                      }}
                    >
                      Delete project
                    </button>
                  </div>
                </>
              )}
              {current && (
                <button
                  className="btn danger"
                  type="button"
                  disabled={busy || sections.length <= 1}
                  title={
                    sections.length <= 1
                      ? "Projects must retain at least one section"
                      : undefined
                  }
                  onClick={async () => {
                    if (
                      confirm(
                        `Delete this section and its ${sectionTaskCounts[current.id] || 0} tasks, including completed tasks?`,
                      ) &&
                      (await run({ action: "delete_section", id: current.id }))
                    )
                      setMode(null);
                  }}
                >
                  Delete section
                </button>
              )}
              {error && <p role="alert">{error}</p>}
              <div className="modal-foot">
                <button
                  className="btn"
                  type="button"
                  onClick={() => setMode(null)}
                >
                  Cancel
                </button>
                <button className="btn primary" disabled={busy}>
                  Save
                </button>
              </div>
            </div>
          </form>
        )}
      </dialog>
    </>
  );
}
