"use client";
import { useEffect, useRef, useState } from "react";
export type Resource = {
  id: string;
  name: string;
  url: string;
  icon: string;
  status: "active" | "archived";
};
export type Placement = {
  id: string;
  resource_id: string;
  project_id: string | null;
  position: number;
};
type Props = {
  resources: Resource[];
  placements: Placement[];
  projects: { id: string; name: string }[];
  command: (body: unknown) => Promise<boolean>;
  error: string;
  location?: string | null;
  compact?: boolean;
};
export function Resources({
  resources,
  placements,
  projects,
  command,
  error,
  location = null,
  compact = false,
}: Props) {
  const [archived, setArchived] = useState(false),
    [edit, setEdit] = useState<Resource | true | null>(null),
    [choose, setChoose] = useState(false),
    [busy, setBusy] = useState(false);
  const ref = useRef<HTMLDialogElement>(null),
    chooseRef = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (edit) ref.current?.showModal();
    else ref.current?.close();
  }, [edit]);
  useEffect(() => {
    if (choose) chooseRef.current?.showModal();
    else chooseRef.current?.close();
  }, [choose]);
  const current = edit === true ? null : edit;
  const visible = compact
    ? placements
        .filter((p) => p.project_id === location)
        .sort((a, b) => a.position - b.position)
        .flatMap((p) =>
          resources.filter(
            (r) => r.id === p.resource_id && r.status === "active",
          ),
        )
    : resources.filter((r) => r.status === (archived ? "archived" : "active"));
  async function run(body: unknown) {
    setBusy(true);
    try {
      return await command(body);
    } finally {
      setBusy(false);
    }
  }
  const card = (r: Resource) => (
    <div key={r.id} className={compact ? "resource-pill" : "resource-card"}>
      <a href={r.url} target="_blank" rel="noopener noreferrer">
        <span>{r.icon}</span>
        <strong>{r.name}</strong>
        {!compact && <small>{resourceHost(r.url)}</small>}
      </a>
      <details className="resource-menu">
        <summary aria-label={`Actions for ${r.name}`}>⋯</summary>
        <div className="resource-actions">
          <button onClick={() => setEdit(r)}>Edit resource</button>
          {compact && (
            <button
              disabled={busy}
              onClick={() =>
                void run({
                  action: "place_resource",
                  id: r.id,
                  project_id: location,
                  remove: true,
                })
              }
            >
              Remove from this location
            </button>
          )}
          <button
            disabled={busy}
            onClick={() =>
              void run({
                action: "change_resource",
                id: r.id,
                archived: r.status !== "archived",
              })
            }
          >
            {r.status === "archived" ? "Restore resource" : "Archive resource"}
          </button>
          <button
            disabled={busy}
            className="danger"
            onClick={() => {
              if (
                confirm(
                  "Permanently delete this resource everywhere? All placements will be removed.",
                )
              )
                void run({ action: "change_resource", id: r.id, remove: true });
            }}
          >
            Delete everywhere
          </button>
        </div>
      </details>
    </div>
  );
  return (
    <>
      <div className={compact ? "section-top" : "pagehead"}>
        <h2>{compact ? "Quick access" : "Resources"}</h2>
        <button
          className={compact ? "textlink" : "btn primary"}
          onClick={() => (compact ? setChoose(true) : setEdit(true))}
        >
          ＋ {compact ? "Add existing or new" : "New resource"}
        </button>
      </div>
      {!compact && (
        <div className="toolbar">
          <button
            className={"btn " + (!archived ? "primary" : "")}
            onClick={() => setArchived(false)}
          >
            Active
          </button>
          <button
            className={"btn " + (archived ? "primary" : "")}
            onClick={() => setArchived(true)}
          >
            Archived
          </button>
        </div>
      )}
      <div className={compact ? "resource-pills" : "resource-grid"}>
        {visible.map(card)}
        {!visible.length && (
          <p className="sub">Add important resources here for fast access.</p>
        )}
      </div>
      <dialog
        className="modal"
        ref={ref}
        onCancel={() => setEdit(null)}
        onClose={() => setEdit(null)}
      >
        {edit && (
          <form
            key={current?.id || "new"}
            onSubmit={async (e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              if (
                await run({
                  action: "save_resource",
                  place_at: !current && compact ? location || "home" : null,
                  id: current?.id || null,
                  name: f.get("name"),
                  url: f.get("url"),
                  icon: f.get("icon"),
                })
              )
                setEdit(null);
            }}
          >
            <div className="modal-head">
              <h2>{current ? "Edit resource" : "New resource"}</h2>
              <button
                type="button"
                className="modal-close"
                aria-label="Close resource editor"
                onClick={() => setEdit(null)}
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
                  maxLength={200}
                  defaultValue={current?.name}
                />
              </label>
              <label className="field">
                URL
                <input
                  name="url"
                  type="url"
                  required
                  maxLength={4096}
                  defaultValue={current?.url}
                />
              </label>
              <label className="field">
                Icon
                <input
                  name="icon"
                  maxLength={32}
                  defaultValue={current?.icon || "🔗"}
                />
              </label>
              {current && (
                <fieldset className="label-picker">
                  <legend>Placements</legend>
                  {[{ id: null, name: "Home" }, ...projects].map((p) => (
                    <label key={p.id || "home"}>
                      <input
                        type="checkbox"
                        checked={placements.some(
                          (x) =>
                            x.resource_id === current.id &&
                            x.project_id === p.id,
                        )}
                        disabled={busy}
                        onChange={(e) =>
                          void run({
                            action: "place_resource",
                            id: current.id,
                            project_id: p.id,
                            remove: !e.target.checked,
                          })
                        }
                      />
                      {p.name}
                    </label>
                  ))}
                </fieldset>
              )}
              {error && <p role="alert">{error}</p>}
              <div className="modal-foot">
                <button
                  type="button"
                  className="btn"
                  onClick={() => setEdit(null)}
                >
                  Cancel
                </button>
                <button className="btn primary" disabled={busy}>
                  Save resource
                </button>
              </div>
            </div>
          </form>
        )}
      </dialog>
      <dialog
        className="modal"
        ref={chooseRef}
        onCancel={() => setChoose(false)}
        onClose={() => setChoose(false)}
      >
        <div className="modal-head">
          <h2>Add resource</h2>
          <button
            className="modal-close"
            aria-label="Close resource picker"
            onClick={() => setChoose(false)}
          >
            ×
          </button>
        </div>
        <div className="modal-body">
          {resources
            .filter((r) => r.status === "active")
            .map((r) => (
              <label className="placement-choice" key={r.id}>
                <input
                  type="checkbox"
                  checked={placements.some(
                    (p) => p.resource_id === r.id && p.project_id === location,
                  )}
                  disabled={busy}
                  onChange={(e) =>
                    void run({
                      action: "place_resource",
                      id: r.id,
                      project_id: location,
                      remove: !e.target.checked,
                    })
                  }
                />
                {r.icon} {r.name}
              </label>
            ))}
          {error && <p role="alert">{error}</p>}
          <div className="modal-foot">
            <button
              className="btn"
              onClick={() => {
                setChoose(false);
                setEdit(true);
              }}
            >
              Create new resource
            </button>
            <button className="btn primary" onClick={() => setChoose(false)}>
              Done
            </button>
          </div>
        </div>
      </dialog>
    </>
  );
}

function resourceHost(url: string) {
  try {
    return new URL(url).hostname;
  } catch {
    return url;
  }
}
