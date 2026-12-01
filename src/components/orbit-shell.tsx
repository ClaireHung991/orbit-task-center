"use client";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type FormEvent,
} from "react";
import { SectionBoard } from "./section-board";
import { ProjectControls } from "./project-controls";
import { Icon } from "./icon";
import {
  TaskDragProvider,
  DragTask,
  TaskDropZone,
  type TaskContext,
} from "./task-drag";
import { Resources, type Resource, type Placement } from "./resources";
import { localDate, shiftDate, orderTasks, type Task } from "@/domain/tasks";
import { browserSupabase } from "@/lib/supabase/browser";
import { hasSupabaseConfig } from "@/lib/config";
type Project = { id: string; name: string; status: "active" | "archived" };
type Section = {
  id: string;
  project_id: string;
  name: string;
  position: number;
};
type Label = { id: string; name: string };
type Workspace = {
  reminders: {
    task_id: string;
    reminder_date: string;
    reminder_time: string | null;
  }[];
  resources: Resource[];
  resource_placements: Placement[];
  tasks: Task[];
  projects: Project[];
  sections: Section[];
  labels: Label[];
  task_labels: { task_id: string; label_id: string }[];
  task_positions: {
    task_id: string;
    context_type: string;
    context_key: string;
    position: number;
  }[];
};
const empty: Workspace = {
  reminders: [],
  resources: [],
  resource_placements: [],
  tasks: [],
  projects: [],
  sections: [],
  labels: [],
  task_labels: [],
  task_positions: [],
};
const navItems = [
  ["home", "Home"],
  ["inbox", "Inbox"],
  ["today", "Today"],
  ["upcoming", "Upcoming"],
] as const;
const priorities = ["#DC4437", "#F28C00", "#3478E5", "#9CA3AF"];
async function request(url: string, method: string, body: unknown) {
  const response = await fetch(url, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "Request failed.");
  return data;
}
export function OrbitShell({ displayName }: { displayName: string }) {
  const [data, setData] = useState<Workspace>(empty),
    [view, setView] = useState("home"),
    [projectQuery, setProjectQuery] = useState(""),
    [archivedProjects, setArchivedProjects] = useState(false),
    [showCompleted, setShowCompleted] = useState(false),
    [labelQuery, setLabelQuery] = useState(""),
    [selectedLabel, setSelectedLabel] = useState(""),
    [labelStatus, setLabelStatus] = useState("open"),
    [project, setProject] = useState(""),
    [menu, setMenu] = useState(false),
    [settings, setSettings] = useState(false),
    [editor, setEditor] = useState<Task | true | null>(null),
    [error, setError] = useState(""),
    [loaded, setLoaded] = useState(false),
    [online, setOnline] = useState(true),
    [busy, setBusy] = useState(false),
    [notice, setNotice] = useState(""),
    [today, setToday] = useState(""),
    [anchor, setAnchor] = useState(""),
    [theme, setTheme] = useState("system"),
    [name, setName] = useState(displayName),
    [editLabel, setEditLabel] = useState<string | null>(null),
    [entity, setEntity] = useState<"project" | "label" | null>(null);
  const lastDrag = useRef(0);
  const loadVersion = useRef(0);
  const editorRef = useRef<HTMLDialogElement>(null),
    settingsRef = useRef<HTMLDialogElement>(null),
    entityRef = useRef<HTMLDialogElement>(null);
  const reload = useCallback(async () => {
    const version = ++loadVersion.current;
    try {
      const response = await fetch("/api/workspace", { cache: "no-store" });
      if (!response.ok)
        throw new Error(
          "Unable to load your workspace. Check your connection and sign-in.",
        );
      const loaded: Workspace = { ...empty, ...(await response.json()) };
      loaded.tasks = loaded.tasks.map((task) => {
        const reminder = loaded.reminders.find((r) => r.task_id === task.id);
        return {
          ...task,
          reminder_date: reminder?.reminder_date || null,
          reminder_time: reminder?.reminder_time || null,
        };
      });
      if (version !== loadVersion.current) return;
      setData(loaded);
      setLoaded(true);
      setError("");
    } catch (e) {
      if (version === loadVersion.current) setError((e as Error).message);
    }
  }, []);
  useEffect(() => {
    const updateDate = () => {
      const d = localDate(
        new Date(),
        Intl.DateTimeFormat().resolvedOptions().timeZone,
      );
      setToday(d);
      setAnchor((a) => a || d);
    };
    const initial = requestAnimationFrame(() => {
      updateDate();
      void reload();
      setOnline(navigator.onLine);
      let stored = "system";
      try {
        stored = localStorage.getItem("orbit-theme") || "system";
      } catch {}
      setTheme(stored);
      if (stored !== "system") document.documentElement.dataset.theme = stored;
    });
    const refresh = () => {
      setOnline(navigator.onLine);
      updateDate();
      if (navigator.onLine && !document.hidden) void reload();
    };
    window.addEventListener("online", refresh);
    window.addEventListener("offline", refresh);
    document.addEventListener("visibilitychange", refresh);
    const timer = setInterval(refresh, 60000);
    return () => {
      cancelAnimationFrame(initial);
      clearInterval(timer);
      window.removeEventListener("online", refresh);
      window.removeEventListener("offline", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [reload]);
  useEffect(() => {
    if (!hasSupabaseConfig()) return;
    const report = () => {
      if (document.hidden || !navigator.onLine) return;
      void request("/api/commands", "POST", {
        action: "report_timezone",
        zone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        observed_at: new Date().toISOString(),
      }).catch(() =>
        setError(
          "Your timezone could not be synchronized. Check your connection.",
        ),
      );
    };
    report();
    const timer = setInterval(report, 300000);
    document.addEventListener("visibilitychange", report);
    window.addEventListener("online", report);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", report);
      window.removeEventListener("online", report);
    };
  }, []);
  useEffect(() => {
    if (!hasSupabaseConfig()) return;
    const client = browserSupabase();
    const channel = client
      .channel("orbit:workspace", { config: { private: true } })
      .on("broadcast", { event: "changed" }, () => void reload())
      .subscribe();
    return () => {
      void client.removeChannel(channel);
    };
  }, [reload]);
  useEffect(() => {
    if (editor) editorRef.current?.showModal();
    else editorRef.current?.close();
  }, [editor]);
  useEffect(() => {
    if (settings) settingsRef.current?.showModal();
    else settingsRef.current?.close();
  }, [settings]);
  useEffect(() => {
    if (entity) entityRef.current?.showModal();
    else entityRef.current?.close();
  }, [entity]);
  useEffect(() => {
    const listener = (event: KeyboardEvent) => {
      if (
        event.key.toLowerCase() === "q" &&
        !event.ctrlKey &&
        !event.metaKey &&
        !event.altKey &&
        !(event.target as HTMLElement).closest(
          "input,textarea,select,[contenteditable]",
        ) &&
        !document.querySelector("dialog[open]")
      ) {
        event.preventDefault();
        setEditor(true);
      }
    };
    document.addEventListener("keydown", listener);
    return () => document.removeEventListener("keydown", listener);
  }, []);
  const active = data.tasks.filter(
    (t) =>
      t.status === "todo" &&
      (!t.project_id ||
        data.projects.some(
          (p) => p.id === t.project_id && p.status === "active",
        )),
  );
  const sorted = (tasks: Task[], type: string, key: string) =>
    orderTasks(
      tasks,
      Object.fromEntries(
        data.task_positions
          .filter((p) => p.context_type === type && p.context_key === key)
          .map((p) => [p.task_id, p.position]),
      ),
    );
  const overdue = sorted(
    active.filter((t) => t.due_date && t.due_date < today),
    "overdue",
    "overdue",
  );
  const due = sorted(
    active.filter((t) => t.due_date === today),
    "daily",
    today,
  );
  const todayItems = [
    ...due,
    ...active.filter(
      (t) =>
        t.reminder_date === today &&
        !t.reminder_time &&
        (!t.due_date || t.due_date > today),
    ),
  ];
  const currentProject = data.projects.find((p) => p.id === project);
  const navigate = (next: string) => {
    setView(next);
    setMenu(false);
  };
  async function mutate(url: string, method: string, body: unknown) {
    setBusy(true);
    setError("");
    try {
      await request(url, method, body);
      await reload();
      return true;
    } catch (e) {
      setError((e as Error).message);
      return false;
    } finally {
      setBusy(false);
    }
  }
  async function toggle(task: Task) {
    if (
      await mutate("/api/tasks", "PATCH", {
        id: task.id,
        updated_at: task.updated_at,
        completed: task.status !== "completed",
      })
    )
      setNotice(
        task.status === "completed" ? "Task restored" : "Task completed",
      );
  }
  function taskRow(task: Task) {
    const context: TaskContext =
      view === "project"
        ? { type: "project_section", key: task.section_id! }
        : view === "inbox"
          ? { type: "inbox", key: "inbox" }
          : task.due_date && task.due_date < today && view !== "upcoming"
            ? { type: "overdue", key: "overdue" }
            : { type: "daily", key: task.due_date || today };
    const peers = sorted(
      active.filter((t) =>
        context.type === "project_section"
          ? t.section_id === context.key
          : context.type === "inbox"
            ? !t.project_id
            : context.type === "overdue"
              ? Boolean(t.due_date && t.due_date < today)
              : t.due_date === context.key,
      ),
      context.type,
      context.key,
    );
    const nextId =
      peers[peers.findIndex((t) => t.id === task.id) + 1]?.id || null;
    return (
      <DragTask
        key={task.id}
        task={task}
        context={context}
        nextId={nextId}
        disabled={
          busy ||
          !online ||
          view === "completed" ||
          view === "label-detail" ||
          task.status === "completed"
        }
      >
        <div
          className="task-row"
          key={task.id}
          style={
            { "--priority": priorities[task.priority - 1] } as CSSProperties
          }
        >
          <button
            className={"check " + (task.status === "completed" ? "done" : "")}
            aria-label={`${task.status === "completed" ? "Restore" : "Complete"} ${task.title}`}
            disabled={!online || busy}
            onClick={() => void toggle(task)}
          >
            {task.status === "completed" ? "✓" : ""}
          </button>
          <button
            className="task-main"
            onClick={() => {
              if (Date.now() - lastDrag.current < 250) return;
              setEditor({
                ...task,
                label_ids: data.task_labels
                  .filter((x) => x.task_id === task.id)
                  .map((x) => x.label_id),
              });
            }}
          >
            <span
              className={
                "task-title " + (task.status === "completed" ? "done" : "")
              }
            >
              {task.title}
            </span>
            <span className="meta">
              {task.due_date && (
                <span className={task.due_date < today ? "overdue" : "today"}>
                  ⚑ {task.due_date}
                  {task.due_time ? " · " + task.due_time.slice(0, 5) : ""}
                </span>
              )}
              {task.project_id && (
                <span>
                  # {data.projects.find((p) => p.id === task.project_id)?.name}
                </span>
              )}
              {data.task_labels
                .filter((t) => t.task_id === task.id)
                .map((t) => (
                  <span className="chip" key={t.label_id}>
                    {data.labels.find((l) => l.id === t.label_id)?.name}
                  </span>
                ))}
            </span>
          </button>
          <button
            className="row-actions"
            aria-label={`Edit ${task.title}`}
            onClick={() => {
              if (Date.now() - lastDrag.current < 250) return;
              setEditor({
                ...task,
                label_ids: data.task_labels
                  .filter((x) => x.task_id === task.id)
                  .map((x) => x.label_id),
              });
            }}
          >
            ⋯
          </button>
        </div>
      </DragTask>
    );
  }
  const taskList = (tasks: Task[]) =>
    tasks.length ? (
      tasks.map(taskRow)
    ) : (
      <div className="empty">
        <b>Nothing here yet</b>
      </div>
    );
  const navigation = (id: string, label: string) => (
    <button
      key={id}
      className={"nav " + (view === id ? "active" : "")}
      aria-current={view === id ? "page" : undefined}
      onClick={() => navigate(id)}
    >
      <Icon name={id} />
      {label}
      {id === "inbox" && (
        <span className="count">
          {active.filter((t) => !t.project_id).length}
        </span>
      )}
      {id === "today" && (
        <span className="count">{due.length + overdue.length}</span>
      )}
    </button>
  );
  async function saveTask(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const edit = editor === true ? null : editor;
    const payload = {
      ...(edit ? { id: edit.id, updated_at: edit.updated_at } : {}),
      title: form.get("title"),
      description: form.get("description"),
      priority: Number(form.get("priority")),
      project_id: form.get("project_id") || null,
      section_id: form.get("section_id") || null,
      due_date: form.get("due_date") || null,
      due_time: form.get("due_time") || null,
      reminder_date: form.get("reminder_date") || null,
      reminder_time: form.get("reminder_time") || null,
      label_ids: form.getAll("label_ids"),
    };
    if (await mutate("/api/tasks", "POST", payload)) {
      setEditor(null);
      setNotice(edit ? "Task updated" : "Task created");
    }
  }
  const current = editor && editor !== true ? editor : null;
  return (
    <TaskDragProvider
      onSectionReorder={(ids) =>
        void mutate("/api/commands", "POST", {
          action: "reorder_sections",
          project_id: project,
          ids,
        })
      }
      onDragFinished={() => {
        lastDrag.current = Date.now();
      }}
      onMove={(task, context, beforeId) =>
        void mutate("/api/commands", "POST", {
          action: "move_task",
          id: task.id,
          updated_at: task.updated_at,
          target_type: context.type,
          target_key: context.key,
          before_id: beforeId,
        })
      }
    >
      <div className="app">
        <aside className="sidebar">
          <div className="profile-wrap">
            <button
              className="profile-trigger"
              aria-expanded={menu}
              onClick={() => setMenu(!menu)}
            >
              <span className="profile-avatar">{name[0]?.toUpperCase()}</span>
              <span className="profile-name">{name}</span>
              <span>⌄</span>
            </button>
            {menu && (
              <div className="user-menu">
                <div className="user-menu-header">
                  <strong>{name}</strong>
                  <span>Personal workspace</span>
                </div>
                <button
                  onClick={() => {
                    setSettings(true);
                    setMenu(false);
                  }}
                >
                  <Icon name="settings" /> Settings
                </button>
                <form action="/auth/signout" method="post">
                  <button type="submit">Sign out</button>
                </form>
              </div>
            )}
          </div>
          <div className="sidebar-quick">
            <button
              className="btn primary sidebar-add"
              onClick={() => setEditor(true)}
            >
              ＋ Add task <span className="kbd">Q</span>
            </button>
            <button
              className="btn sidebar-mic"
              aria-label="Add task by voice"
              onClick={() => setNotice("Voice capture is not available yet.")}
            >
              <Icon name="mic" />
            </button>
          </div>
          <div className="sidebar-heading">Workspace</div>
          {navItems.map(([id, label]) => navigation(id, label))}
          <div className="sidebar-heading">
            Projects{" "}
            <button
              className="small-btn"
              aria-label="New project"
              onClick={() => setEntity("project")}
            >
              ＋
            </button>
          </div>
          {data.projects
            .filter((p) => p.status === "active")
            .map((p) => (
              <button
                className={
                  "nav project-nav " +
                  (view === "project" && project === p.id ? "active" : "")
                }
                key={p.id}
                onClick={() => {
                  setProject(p.id);
                  navigate("project");
                }}
              >
                <span>#</span>
                {p.name}
                <span className="count">
                  {active.filter((t) => t.project_id === p.id).length || ""}
                </span>
              </button>
            ))}
          {navigation("projects", "All projects & archives")}
          <div className="sidebar-heading">More</div>
          {navigation("resources", "Resources")}
          {navigation("completed", "Completed")}
          {navigation("labels", "Manage Labels")}
        </aside>
        <main className="main">
          <div className="content">
            {!online && (
              <p role="alert" className="notice">
                You’re offline. Changes require a connection.
              </p>
            )}
            {error && (
              <div role="alert" className="notice error">
                {error}{" "}
                <button className="textlink" onClick={() => void reload()}>
                  Retry
                </button>
              </div>
            )}
            {!loaded ? (
              <p role="status">Loading your workspace…</p>
            ) : (
              <>
                {view === "home" && (
                  <>
                    <div className="home-date-head">
                      <h1>
                        {today
                          ? new Date(today + "T12:00:00").toLocaleDateString(
                              "en-US",
                              {
                                weekday: "long",
                                month: "short",
                                day: "numeric",
                              },
                            )
                          : ""}
                      </h1>
                    </div>
                    <div className="home-summary-pills">
                      <button
                        className="home-stat-pill"
                        onClick={() => navigate("today")}
                      >
                        <strong>{due.length}</strong> due today
                      </button>
                      <button
                        className="home-stat-pill overdue"
                        onClick={() => navigate("today")}
                      >
                        <strong>{overdue.length}</strong> overdue
                      </button>
                    </div>
                    <div className="dashboard-grid">
                      <div className="stack">
                        <section className="card panel">
                          <div className="section-top">
                            <h2>Focus for today</h2>
                            <button
                              className="textlink"
                              onClick={() => navigate("today")}
                            >
                              Open Today →
                            </button>
                          </div>
                          {overdue.length > 0 && (
                            <>
                              <div className="group-title">
                                Overdue · {overdue.length}
                              </div>
                              {overdue.slice(0, 4).map(taskRow)}
                            </>
                          )}
                          {due.length > 0 && (
                            <>
                              <div className="group-title">
                                Today · {due.length}
                              </div>
                              {due.slice(0, 5).map(taskRow)}
                            </>
                          )}
                          {!overdue.length && !due.length && (
                            <div className="empty">
                              <b>All clear.</b>No tasks due or overdue.
                            </div>
                          )}
                        </section>
                      </div>
                      <div className="stack">
                        <section className="card panel">
                          <div className="section-top">
                            <h2>Coming up on your calendar</h2>
                          </div>
                          <p className="sub">
                            Google Calendar is not connected.
                          </p>
                        </section>
                        <section className="card panel">
                          <Resources
                            compact
                            resources={data.resources}
                            placements={data.resource_placements}
                            projects={data.projects}
                            command={(body) =>
                              mutate("/api/commands", "POST", body)
                            }
                            error={error}
                          />
                        </section>
                      </div>
                    </div>
                  </>
                )}
                {view === "inbox" && (
                  <>
                    <header className="pagehead">
                      <div>
                        <div className="eyebrow">Tasks</div>
                        <h1>Inbox</h1>
                        <p className="sub">Tasks without a project.</p>
                      </div>
                    </header>
                    <div className="card list-shell">
                      {taskList(
                        sorted(
                          active.filter((t) => !t.project_id),
                          "inbox",
                          "inbox",
                        ),
                      )}
                    </div>
                  </>
                )}
                {view === "today" && (
                  <>
                    <header className="pagehead">
                      <h1>Today</h1>
                    </header>
                    <div className="today-layout">
                      <section className="card panel">
                        <h2>Overdue · {overdue.length}</h2>
                        {taskList(overdue)}
                      </section>
                      <section className="card panel">
                        <h2>Today · {todayItems.length}</h2>
                        {taskList(todayItems)}
                      </section>
                      <section className="card panel">
                        <h2>Today’s Schedule</h2>
                        <p className="sub">Google Calendar is not connected.</p>
                      </section>
                    </div>
                  </>
                )}
                {view === "upcoming" && (
                  <>
                    <header className="pagehead">
                      <h1>Upcoming</h1>
                    </header>
                    <div className="toolbar">
                      <button
                        className="btn"
                        onClick={() => setAnchor(shiftDate(anchor, -7))}
                      >
                        ‹ Earlier
                      </button>
                      <button className="btn" onClick={() => setAnchor(today)}>
                        Today
                      </button>
                      <button
                        className="btn"
                        onClick={() => setAnchor(shiftDate(anchor, 7))}
                      >
                        Later ›
                      </button>
                    </div>
                    <div className="daily-board">
                      {Array.from({ length: 14 }, (_, i) =>
                        shiftDate(anchor, i),
                      ).map((date) => (
                        <section className="daily-col" key={date}>
                          <h2>
                            {new Date(date + "T12:00:00").toLocaleDateString(
                              "en-US",
                              { weekday: "long" },
                            )}
                          </h2>
                          <p className="sub">{date}</p>
                          <TaskDropZone context={{ type: "daily", key: date }}>
                            {taskList(
                              sorted(
                                active.filter((t) => t.due_date === date),
                                "daily",
                                date,
                              ),
                            )}
                          </TaskDropZone>
                        </section>
                      ))}
                    </div>
                  </>
                )}
                {view === "completed" && (
                  <>
                    <header className="pagehead">
                      <h1>Completed</h1>
                    </header>
                    <div className="card list-shell">
                      {taskList(
                        data.tasks
                          .filter((t) => t.status === "completed")
                          .sort((a, b) =>
                            (b.completed_at || "").localeCompare(
                              a.completed_at || "",
                            ),
                          ),
                      )}
                    </div>
                  </>
                )}
                {view === "projects" && (
                  <>
                    <header className="pagehead">
                      <h1>All projects & archives</h1>
                      <button
                        className="btn primary"
                        onClick={() => setEntity("project")}
                      >
                        ＋ New project
                      </button>
                    </header>
                    <div className="toolbar">
                      <input
                        aria-label="Search projects"
                        placeholder="Search projects…"
                        value={projectQuery}
                        onChange={(e) => setProjectQuery(e.target.value)}
                      />
                      <button
                        className="btn"
                        aria-pressed={!archivedProjects}
                        onClick={() => setArchivedProjects(false)}
                      >
                        Active
                      </button>
                      <button
                        className="btn"
                        aria-pressed={archivedProjects}
                        onClick={() => setArchivedProjects(true)}
                      >
                        Archived
                      </button>
                    </div>
                    {data.projects
                      .filter(
                        (p) =>
                          p.status ===
                            (archivedProjects ? "archived" : "active") &&
                          p.name
                            .toLowerCase()
                            .includes(projectQuery.toLowerCase()),
                      )
                      .map((p) => (
                        <button
                          className="card panel project-card"
                          key={p.id}
                          onClick={() => {
                            setProject(p.id);
                            navigate("project");
                          }}
                        >
                          <h2># {p.name}</h2>
                          <p className="sub">{p.status}</p>
                        </button>
                      ))}
                  </>
                )}
                {view === "project" && currentProject && (
                  <>
                    <header className="pagehead">
                      <h1>
                        # {data.projects.find((p) => p.id === project)?.name}
                      </h1>
                      <ProjectControls
                        project={currentProject}
                        sections={data.sections.filter(
                          (s) => s.project_id === project,
                        )}
                        taskCount={
                          data.tasks.filter((t) => t.project_id === project)
                            .length
                        }
                        sectionTaskCounts={Object.fromEntries(
                          data.sections.map((s) => [
                            s.id,
                            data.tasks.filter((t) => t.section_id === s.id)
                              .length,
                          ]),
                        )}
                        command={(body) =>
                          mutate("/api/commands", "POST", body)
                        }
                        error={error}
                      />
                    </header>
                    <label className="show-completed">
                      <input
                        type="checkbox"
                        checked={showCompleted}
                        onChange={(e) => setShowCompleted(e.target.checked)}
                      />{" "}
                      Show Completed
                    </label>
                    <Resources
                      compact
                      location={project}
                      resources={data.resources}
                      placements={data.resource_placements}
                      projects={data.projects}
                      command={(body) => mutate("/api/commands", "POST", body)}
                      error={error}
                    />
                    <SectionBoard
                      sections={data.sections.filter(
                        (s) => s.project_id === project,
                      )}
                      render={(s) => (
                        <TaskDropZone
                          context={{ type: "project_section", key: s.id }}
                        >
                          {taskList(
                            sorted(
                              data.tasks.filter(
                                (t) =>
                                  t.section_id === s.id &&
                                  (showCompleted || t.status === "todo"),
                              ),
                              "project_section",
                              s.id,
                            ),
                          )}
                        </TaskDropZone>
                      )}
                    />
                  </>
                )}
                {view === "labels" && (
                  <>
                    <header className="pagehead">
                      <h1>Manage Labels</h1>
                      <button
                        className="btn primary"
                        onClick={() => {
                          setEditLabel(null);
                          setEntity("label");
                        }}
                      >
                        ＋ New label
                      </button>
                    </header>
                    <input
                      aria-label="Search labels"
                      placeholder="Search labels…"
                      value={labelQuery}
                      onChange={(e) => setLabelQuery(e.target.value)}
                    />
                    <div className="card panel">
                      {data.labels
                        .filter((l) =>
                          l.name
                            .toLowerCase()
                            .includes(labelQuery.toLowerCase()),
                        )
                        .map((l) => (
                          <div className="label-row" key={l.id}>
                            <button
                              className="textlink"
                              onClick={() => {
                                setSelectedLabel(l.id);
                                navigate("label-detail");
                              }}
                            >
                              # {l.name}
                            </button>
                            <span>
                              {
                                data.task_labels.filter(
                                  (t) => t.label_id === l.id,
                                ).length
                              }{" "}
                              tasks
                            </span>
                            <button
                              className="btn"
                              onClick={() => {
                                setEditLabel(l.id);
                                setEntity("label");
                              }}
                            >
                              Rename
                            </button>
                            <button
                              className="btn"
                              onClick={() => {
                                if (
                                  confirm(
                                    "Delete this label? Tasks will be preserved.",
                                  )
                                )
                                  void mutate("/api/commands", "POST", {
                                    action: "delete_label",
                                    id: l.id,
                                  });
                              }}
                            >
                              Delete
                            </button>
                          </div>
                        ))}
                    </div>
                  </>
                )}
                {view === "label-detail" && (
                  <>
                    <button className="btn" onClick={() => navigate("labels")}>
                      ← Manage Labels
                    </button>
                    <h1>
                      {data.labels.find((l) => l.id === selectedLabel)?.name}
                    </h1>
                    <div className="toolbar">
                      {["open", "completed", "all"].map((status) => (
                        <button
                          key={status}
                          className={
                            "btn " + (labelStatus === status ? "primary" : "")
                          }
                          onClick={() => setLabelStatus(status)}
                        >
                          {status}
                        </button>
                      ))}
                    </div>
                    <div className="card list-shell">
                      {taskList(
                        data.tasks
                          .filter((t) =>
                            data.task_labels.some(
                              (l) =>
                                l.task_id === t.id &&
                                l.label_id === selectedLabel,
                            ),
                          )
                          .filter(
                            (t) =>
                              labelStatus === "all" ||
                              (labelStatus === "completed"
                                ? t.status === "completed"
                                : t.status === "todo"),
                          )
                          .sort(
                            (a, b) =>
                              a.priority - b.priority ||
                              b.created_at.localeCompare(a.created_at),
                          ),
                      )}
                    </div>
                  </>
                )}
                {view === "resources" && (
                  <Resources
                    resources={data.resources}
                    placements={data.resource_placements}
                    projects={data.projects}
                    command={(body) => mutate("/api/commands", "POST", body)}
                    error={error}
                  />
                )}
              </>
            )}
          </div>
        </main>
        <nav className="mobilebar">
          {[...navItems, ["projects", "Projects"]].map(([id, label]) => (
            <button
              key={id}
              className={view === id ? "active" : ""}
              onClick={() => navigate(id)}
            >
              <Icon name={id} />
              <span>{label}</span>
            </button>
          ))}
        </nav>
        <button
          className="mobile-profile"
          aria-label="Settings"
          onClick={() => setSettings(true)}
        >
          <Icon name="settings" />
        </button>
        <button
          className="fab"
          aria-label="Add task"
          onClick={() => setEditor(true)}
        >
          ＋
        </button>
        {notice && (
          <div role="status" className="toast" onClick={() => setNotice("")}>
            {notice}
            <button
              aria-label="Dismiss notification"
              onClick={() => setNotice("")}
            >
              ×
            </button>
          </div>
        )}
        <dialog
          ref={editorRef}
          className="modal task-modal"
          onCancel={() => setEditor(null)}
          onClose={() => setEditor(null)}
        >
          {editor && (
            <form key={current?.id || "new"} onSubmit={saveTask}>
              <div className="modal-head">
                <h2>{current ? "Edit task" : "Add task"}</h2>
                <button
                  type="button"
                  className="modal-close"
                  aria-label="Close task editor"
                  onClick={() => setEditor(null)}
                >
                  ×
                </button>
              </div>
              <div className="modal-body">
                <label className="field">
                  Task title *
                  <input
                    name="title"
                    autoFocus
                    required
                    maxLength={1000}
                    defaultValue={current?.title}
                  />
                </label>
                <label className="field">
                  Description (optional)
                  <textarea
                    name="description"
                    rows={2}
                    maxLength={20000}
                    defaultValue={current?.description}
                    placeholder="Add helpful details…"
                  />
                </label>
                <TaskFields current={current} data={data} />
                <div className="schedule-group">
                  <h3>Target completion</h3>
                  <div className="form-grid">
                    <label className="field">
                      Date
                      <input
                        type="date"
                        name="due_date"
                        defaultValue={current?.due_date || ""}
                      />
                    </label>
                    <label className="field">
                      Time (24 hour)
                      <input
                        name="due_time"
                        placeholder="HH:mm"
                        pattern="([01][0-9]|2[0-3]):[0-5][0-9]"
                        defaultValue={current?.due_time?.slice(0, 5) || ""}
                      />
                    </label>
                  </div>
                </div>
                <div className="schedule-group">
                  <h3>Reminder</h3>
                  <div className="form-grid">
                    <label className="field">
                      Reminder date
                      <input
                        type="date"
                        name="reminder_date"
                        defaultValue={current?.reminder_date || ""}
                      />
                    </label>
                    <label className="field">
                      Reminder time (24 hour)
                      <input
                        name="reminder_time"
                        placeholder="HH:mm"
                        pattern="([01][0-9]|2[0-3]):[0-5][0-9]"
                        defaultValue={current?.reminder_time?.slice(0, 5) || ""}
                      />
                    </label>
                  </div>
                </div>
                <p className="field-help">
                  Target completion and reminder are independent. Times use 24
                  hour format. Push delivery is not enabled yet.
                </p>
                {error && <p role="alert">{error}</p>}
                <div className="modal-foot">
                  {current && (
                    <button
                      type="button"
                      className="btn danger"
                      disabled={busy || !online}
                      onClick={async () => {
                        if (
                          confirm("Permanently delete this task?") &&
                          (await mutate("/api/tasks", "DELETE", {
                            id: current.id,
                            updated_at: current.updated_at,
                          }))
                        )
                          setEditor(null);
                      }}
                    >
                      Delete
                    </button>
                  )}
                  <button
                    type="button"
                    className="btn"
                    onClick={() => setEditor(null)}
                  >
                    Cancel
                  </button>
                  <button className="btn primary" disabled={busy || !online}>
                    {busy
                      ? "Saving…"
                      : current
                        ? "Save changes"
                        : "Create task"}
                  </button>
                </div>
              </div>
            </form>
          )}
        </dialog>
        <dialog
          ref={settingsRef}
          className="modal"
          onCancel={() => setSettings(false)}
          onClose={() => setSettings(false)}
        >
          <div className="modal-head">
            <h2>Settings</h2>
            <button
              className="modal-close"
              aria-label="Close settings"
              onClick={() => setSettings(false)}
            >
              ×
            </button>
          </div>
          <div className="modal-body">
            <h3>General</h3>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (
                  await mutate("/api/commands", "POST", {
                    action: "update_profile",
                    name,
                    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
                  })
                )
                  setNotice("Settings saved");
              }}
            >
              <label className="field">
                Display name
                <input
                  value={name}
                  maxLength={80}
                  required
                  onChange={(e) => setName(e.target.value)}
                />
              </label>
              <p className="sub">Time format: 24 hour</p>
              <button className="btn" disabled={busy}>
                Save
              </button>
            </form>
            <h3>Appearance</h3>
            <div className="toolbar">
              {["light", "dark", "system"].map((t) => (
                <button
                  key={t}
                  className={"btn " + (theme === t ? "primary" : "")}
                  aria-pressed={theme === t}
                  onClick={() => {
                    setTheme(t);
                    if (t === "system")
                      delete document.documentElement.dataset.theme;
                    else document.documentElement.dataset.theme = t;
                    try {
                      localStorage.setItem("orbit-theme", t);
                    } catch {}
                  }}
                >
                  {t}
                </button>
              ))}
            </div>
            <form action="/auth/signout" method="post">
              <button className="btn" type="submit">
                Sign out
              </button>
            </form>
          </div>
        </dialog>
        <dialog
          ref={entityRef}
          className="modal"
          onCancel={() => setEntity(null)}
          onClose={() => setEntity(null)}
        >
          {entity && (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const value = new FormData(e.currentTarget).get("name");
                if (
                  await mutate("/api/commands", "POST", {
                    action:
                      entity === "project" ? "create_project" : "save_label",
                    name: value,
                    ...(entity === "label" ? { id: editLabel } : {}),
                  })
                )
                  setEntity(null);
              }}
            >
              <div className="modal-head">
                <h2>
                  {editLabel && entity === "label" ? "Rename" : "New"} {entity}
                </h2>
              </div>
              <div className="modal-body">
                <label className="field">
                  Name
                  <input
                    name="name"
                    required
                    maxLength={entity === "project" ? 160 : 80}
                    defaultValue={
                      entity === "label"
                        ? data.labels.find((l) => l.id === editLabel)?.name
                        : undefined
                    }
                  />
                </label>
                {error && <p role="alert">{error}</p>}
                <div className="modal-foot">
                  <button
                    className="btn"
                    type="button"
                    onClick={() => setEntity(null)}
                  >
                    Cancel
                  </button>
                  <button className="btn primary" disabled={busy}>
                    Create
                  </button>
                </div>
              </div>
            </form>
          )}
        </dialog>
      </div>
    </TaskDragProvider>
  );
}
function TaskFields({
  current,
  data,
}: {
  current: Task | null;
  data: Workspace;
}) {
  const [project, setProject] = useState(current?.project_id || "");
  return (
    <>
      <div className="form-grid">
        <label className="field">
          Project
          <select
            name="project_id"
            value={project}
            onChange={(e) => setProject(e.target.value)}
          >
            <option value="">Inbox</option>
            {data.projects
              .filter((p) => p.status === "active")
              .map((p) => (
                <option value={p.id} key={p.id}>
                  {p.name}
                </option>
              ))}
          </select>
        </label>
        <label className="field">
          Priority
          <select name="priority" defaultValue={current?.priority || 4}>
            {[1, 2, 3, 4].map((p) => (
              <option value={p} key={p}>
                P{p}
              </option>
            ))}
          </select>
        </label>
      </div>
      {project && (
        <label className="field">
          Section
          <select
            key={project}
            name="section_id"
            defaultValue={
              current?.project_id === project ? current.section_id || "" : ""
            }
          >
            <option value="">First section</option>
            {data.sections
              .filter((s) => s.project_id === project)
              .map((s) => (
                <option value={s.id} key={s.id}>
                  {s.name}
                </option>
              ))}
          </select>
        </label>
      )}
      <fieldset className="label-picker">
        <legend>Labels</legend>
        {data.labels.map((l) => (
          <label key={l.id}>
            <input
              type="checkbox"
              name="label_ids"
              value={l.id}
              defaultChecked={current?.label_ids?.includes(l.id)}
            />
            {l.name}
          </label>
        ))}
        {!data.labels.length && <span className="sub">No labels yet</span>}
      </fieldset>
    </>
  );
}
