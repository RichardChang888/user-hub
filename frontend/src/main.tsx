import IdleSession, { endIdleSession, startIdleSession } from "./IdleSession";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  Activity,
  Boxes,
  Check,
  ChevronRight,
  Copy,
  LockKeyhole,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  Users,
  X,
} from "lucide-react";
import "./styles/tokens.css";
import "./styles/typography.css";
import "./styles.css";
import "./interactive.css";
import "./admin.css";
import "./login-shell.css";
import "./application-edit.css";
import "./styles/design-system.css";
const nativeFetch = window.fetch.bind(window);
sessionStorage.removeItem("userhubAdminToken");
let adminCsrf = "";
const ensureAdminCsrf = async () => {
  if (adminCsrf) return adminCsrf;
  const response = await nativeFetch("/api/v1/admin/auth/csrf", {
    credentials: "same-origin",
  });
  if (!response.ok) throw new Error("Could not initialise request security");
  adminCsrf = (await response.json()).token;
  return adminCsrf;
};
window.fetch = async (input, init = {}) => {
  const headers = new Headers(init.headers || {});
  headers.delete("Authorization");
  const path = typeof input === "string" ? input : "";
  const method = (init.method || "GET").toUpperCase();
  if (
    path.startsWith("/api/v1/admin/") &&
    !["GET", "HEAD", "OPTIONS", "TRACE"].includes(method)
  )
    headers.set("X-XSRF-TOKEN", await ensureAdminCsrf());
  const response = await nativeFetch(input, {
    ...init,
    headers,
    credentials: "same-origin",
  });
  if (
    response.status === 401 &&
    path !== "/api/v1/admin/auth/login" &&
    path !== "/api/v1/admin/auth/me"
  )
    window.location.reload();
  return response;
};
type User = {
  id: string;
  username: string;
  email: string;
  firstName?: string;
  lastName?: string;
  status: string;
  enabled: boolean;
  originApplication: string;
  createdAt: string;
};
type AuditEvent = {
  id: string;
  eventType: string;
  targetUserId?: string;
  actor: string;
  sourceApplication?: string;
  occurredAt: string;
  correlationId: string;
  sourceIp?: string;
  context: Record<string, unknown>;
};
type Section = "Users" | "Applications" | "Security" | "Audit activity";
const sectionPaths: Record<Section, string> = {
  Users: "/",
  Applications: "/applications",
  Security: "/security",
  "Audit activity": "/audit-activity",
};
const sectionFromPath = (): Section =>
  (Object.entries(sectionPaths).find(
    ([, path]) => path === window.location.pathname,
  )?.[0] as Section) || "Users";
const seed: User[] = [
  {
    id: "demo-1",
    username: "amal.ndlovu",
    email: "amal@example.com",
    firstName: "Amal",
    lastName: "Ndlovu",
    status: "ACTIVE",
    enabled: true,
    originApplication: "invoiceZen",
    createdAt: "2026-08-24T10:00:00Z",
  },
  {
    id: "demo-2",
    username: "lee.jacobs",
    email: "lee@example.com",
    firstName: "Lee",
    lastName: "Jacobs",
    status: "ACTIVE",
    enabled: true,
    originApplication: "bookingZen",
    createdAt: "2026-08-25T12:00:00Z",
  },
  {
    id: "demo-3",
    username: "maria.santos",
    email: "maria@example.com",
    firstName: "Maria",
    lastName: "Santos",
    status: "DISABLED",
    enabled: false,
    originApplication: "invoiceZen",
    createdAt: "2026-08-26T08:00:00Z",
  },
];
const apps = [
  { name: "invoiceZen", client: "invoicezen-service", scopes: 4 },
  { name: "bookingZen", client: "bookingzen-service", scopes: 4 },
  { name: "userHub Admin", client: "userhub-admin", scopes: 0 },
];
type ManagedApp = {
  id: string;
  code: string;
  name: string;
  clientId: string;
  description?: string;
  status: string;
  permissions: string[];
  createdAt: string;
};
function App({ signOut }: { signOut: () => void }) {
  const [users, setUsers] = useState<User[]>([]),
    [query, setQuery] = useState(""),
    [live, setLive] = useState(true),
    [section, setSection] = useState<Section>(sectionFromPath),
    [selected, setSelected] = useState<User | null>(null),
    [creating, setCreating] = useState(false),
    [toast, setToast] = useState("");
  const adminToken = "cookie";
  useEffect(() => {
    fetch("/api/v1/users?size=50")
      .then((r) => {
        if (!r.ok) throw 0;
        return r.json();
      })
      .then((d) => setUsers(d.content))
      .catch(() => {
        setUsers(seed);
        setLive(false);
      });
  }, []);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(""), 2600);
    return () => clearTimeout(t);
  }, [toast]);
  useEffect(() => {
    const restoreSection = () => {
      setSection(sectionFromPath());
      setSelected(null);
    };
    window.addEventListener("popstate", restoreSection);
    return () => window.removeEventListener("popstate", restoreSection);
  }, []);
  const shown = useMemo(
    () =>
      users.filter((u) =>
        `${u.username} ${u.email} ${u.firstName} ${u.lastName}`
          .toLowerCase()
          .includes(query.toLowerCase()),
      ),
    [users, query],
  );
  const choose = (s: Section) => {
    if (window.location.pathname !== sectionPaths[s]) {
      window.history.pushState({}, "", sectionPaths[s]);
    }
    setSection(s);
    setSelected(null);
  };
  const save = (u: User) => {
    setUsers((a) => [u, ...a]);
    setCreating(false);
    setToast("User created with temporary password");
  };
  const toggle = async () => {
    if (!selected) return;
    const enabling = selected.status !== "ACTIVE";
    try {
      const r = await fetch(`/api/v1/users/${selected.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: enabling ? "ACTIVE" : "DISABLED",
          enabled: enabling,
        }),
      });
      const text = await r.text();
      const body = text ? JSON.parse(text) : {};
      if (!r.ok) throw new Error(body.message || "Unable to update user");
      setUsers((a) => a.map((x) => (x.id === body.id ? body : x)));
      setSelected(body);
      setToast(
        `User ${body.enabled ? "enabled" : "disabled; active sessions revoked"}`,
      );
    } catch (e) {
      setToast(e instanceof Error ? e.message : "Unable to update user");
    }
  };
  const authenticated = (_: string) => setToast("Administrator signed in");
  return (
    <div className="app">
      <aside>
        <button className="brand" onClick={() => choose("Users")}>
          <span>uH</span>
          <div>
            userHub<small>Identity control</small>
          </div>
        </button>
        <nav>
          <Nav
            label="Users"
            icon={<Users />}
            active={section === "Users"}
            go={choose}
          />
          <Nav
            label="Applications"
            icon={<Boxes />}
            active={section === "Applications"}
            go={choose}
          />
          <Nav
            label="Security"
            icon={<ShieldCheck />}
            active={section === "Security"}
            go={choose}
          />
          <Nav
            label="Audit activity"
            icon={<Activity />}
            active={section === "Audit activity"}
            go={choose}
          />
        </nav>
        <button className="operator" onClick={signOut}>
          <div>RC</div>
          <p>
            Richard Chang<small>Sign out</small>
          </p>
        </button>
      </aside>
      <div className="mobile-topbar">
        <div className="mobile-product">
          <span>uH</span>
          <div>
            <small>userHub</small>
            <strong>{section}</strong>
          </div>
        </div>
        <button
          className="mobile-profile"
          type="button"
          aria-label="Sign out of userHub"
          onClick={signOut}
        >
          RC
        </button>
      </div>
      <main className="page-content">
        {section === "Users" && (
          <UsersPage
            users={users}
            shown={shown}
            query={query}
            setQuery={setQuery}
            live={live}
            create={() => setCreating(true)}
            select={setSelected}
          />
        )}{" "}
        {section === "Applications" && (
          <Applications
            token={adminToken}
            authenticated={authenticated}
            notify={setToast}
          />
        )}{" "}
        {section === "Security" && <Security />}
        {section === "Audit activity" && <Audit token={adminToken} />}
      </main>
      <nav className="mobile-bottom-nav" aria-label="Primary navigation">
        <Nav
          label="Users"
          icon={<Users />}
          active={section === "Users"}
          go={choose}
        />
        <Nav
          label="Applications"
          icon={<Boxes />}
          active={section === "Applications"}
          go={choose}
        />
        <button
          type="button"
          className="mobile-create"
          aria-label="Create user"
          onClick={() => setCreating(true)}
        >
          <Plus />
          <span>Create</span>
        </button>
        <Nav
          label="Security"
          icon={<ShieldCheck />}
          active={section === "Security"}
          go={choose}
        />
        <Nav
          label="Audit activity"
          icon={<Activity />}
          active={section === "Audit activity"}
          go={choose}
        />
      </nav>
      {creating && (
        <Create
          token={adminToken}
          close={() => setCreating(false)}
          save={save}
        />
      )}{" "}
      {selected && (
        <Drawer
          user={selected}
          close={() => setSelected(null)}
          toggle={toggle}
        />
      )}{" "}
      {toast && (
        <div className="toast">
          <Check />
          {toast}
        </div>
      )}
    </div>
  );
}
function Nav({
  label,
  icon,
  active,
  go,
}: {
  label: Section;
  icon: React.ReactNode;
  active: boolean;
  go: (s: Section) => void;
}) {
  return (
    <button
      className={active ? "nav-item active" : "nav-item"}
      onClick={() => go(label)}
    >
      {icon}
      {label}
    </button>
  );
}
function Head({
  eye,
  title,
  copy,
  action,
}: {
  eye: string;
  title: string;
  copy: string;
  action?: React.ReactNode;
}) {
  return (
    <header className="page-intro">
      <div>
        <p className="eyebrow">{eye}</p>
        <h1>{title}</h1>
        <p>{copy}</p>
      </div>
      {action}
    </header>
  );
}
function UsersPage({
  users,
  shown,
  query,
  setQuery,
  live,
  create,
  select,
}: {
  users: User[];
  shown: User[];
  query: string;
  setQuery: (s: string) => void;
  live: boolean;
  create: () => void;
  select: (u: User) => void;
}) {
  return (
    <>
      <Head
        eye="IDENTITY DIRECTORY"
        title="Users"
        copy="Manage identities across your connected product ecosystem."
        action={
          <button className="primary" onClick={create}>
            <Plus />
            Create user
          </button>
        }
      />
      <section className="stats">
        <article>
          <p>Total identities</p>
          <strong>{users.length}</strong>
          <span>Across all applications</span>
        </article>
        <article>
          <p>Active accounts</p>
          <strong>{users.filter((u) => u.status === "ACTIVE").length}</strong>
          <span className="good">Globally enabled</span>
        </article>
        <article>
          <p>Applications</p>
          <strong>3</strong>
          <span>Unique service identities</span>
        </article>
        <article>
          <p>Service security</p>
          <strong>JWT</strong>
          <span className="good">Scoped · 5 min lifetime</span>
        </article>
      </section>
      <section className="panel">
        <div className="toolbar">
          <div className="search">
            <Search />
            <input
              aria-label="Search users"
              placeholder="Search name, email or username"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          <span className={live ? "live" : "demo"}>
            {live ? "Live API" : "Preview data"}
          </span>
        </div>
        <table>
          <thead>
            <tr>
              <th>Identity</th>
              <th>Global status</th>
              <th className="optional-origin">Origin</th>
              <th className="optional-created">Created</th>
              <th className="row-action" />
            </tr>
          </thead>
          <tbody>
            {shown.map((u) => (
              <tr className="clickable" key={u.id} onClick={() => select(u)}>
                <td>
                  <div className="identity">
                    <span>
                      {(u.firstName?.[0] || u.username[0]).toUpperCase()}
                      {u.lastName?.[0]?.toUpperCase()}
                    </span>
                    <div>
                      <b>
                        {u.firstName || u.username} {u.lastName}
                      </b>
                      <small>
                        {u.email} · @{u.username}
                      </small>
                    </div>
                  </div>
                </td>
                <td>
                  <i className={`status ${u.status.toLowerCase()}`}>
                    {u.status}
                  </i>
                </td>
                <td className="optional-origin">
                  <em>{u.originApplication}</em>
                </td>
                <td className="optional-created">
                  {new Date(u.createdAt).toLocaleDateString("en-ZA", {
                    day: "2-digit",
                    month: "short",
                    year: "numeric",
                  })}
                </td>
                <td className="row-action">
                  <ChevronRight />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!shown.length && (
          <div className="empty">No identities match “{query}”.</div>
        )}
        <div className="foot">
          Showing {shown.length} of {users.length} identities
        </div>
      </section>
    </>
  );
}
function Applications({
  token,
  authenticated,
  notify,
}: {
  token: string;
  authenticated: (t: string) => void;
  notify: (s: string) => void;
}) {
  const [data, setData] = useState<ManagedApp[]>([]),
    [adding, setAdding] = useState(false),
    [editing, setEditing] = useState<ManagedApp | null>(null);
  useEffect(() => {
    if (token)
      fetch("/api/v1/admin/applications", {
        headers: { Authorization: `Bearer ${token}` },
      })
        .then((r) => (r.ok ? r.json() : Promise.reject()))
        .then(setData)
        .catch(() => notify("Administrator session expired"));
  }, [token]);
  if (!token) return <AdminLogin authenticated={authenticated} />;
  return (
    <>
      <Head
        eye="CONNECTED ECOSYSTEM"
        title="Applications"
        copy="Register service identities and manage their permissions."
        action={
          <button className="primary" onClick={() => setAdding(true)}>
            <Plus />
            Add application
          </button>
        }
      />
      <section className="card-grid">
        {data.map((a) => (
          <article className="app-card editable" key={a.id}>
            <div className="app-icon">
              <Boxes />
            </div>
            <div>
              <h3>{a.name}</h3>
              <p>{a.clientId}</p>
            </div>
            <i className={`status ${a.status.toLowerCase()}`}>{a.status}</i>
            <dl>
              <div>
                <dt>Granted scopes</dt>
                <dd>{a.permissions.length}</dd>
              </div>
              <div>
                <dt>Application code</dt>
                <dd>{a.code}</dd>
              </div>
            </dl>
            <button className="edit-app" onClick={() => setEditing(a)}>
              Edit application
            </button>
          </article>
        ))}
      </section>
      {!data.length && (
        <section className="panel empty-state">
          <Boxes />
          <h3>No applications registered</h3>
          <p>Add an application to connect a service to userHub.</p>
        </section>
      )}
      {adding && (
        <CreateApplication
          token={token}
          close={() => setAdding(false)}
          created={(a) => {
            setData((d) => [a, ...d]);
            setAdding(false);
            notify("Application registered");
          }}
        />
      )}
      {editing && (
        <EditApplication
          token={token}
          application={editing}
          close={() => setEditing(null)}
          saved={(a) => {
            setData((d) => d.map((x) => (x.id === a.id ? a : x)));
            setEditing(null);
            notify("Application updated");
          }}
          deleted={(id) => {
            setData((d) => d.filter((x) => x.id !== id));
            setEditing(null);
            notify("Application deleted and access revoked");
          }}
        />
      )}
    </>
  );
}
function AdminLogin({ authenticated }: { authenticated: (t: string) => void }) {
  const [user, setUser] = useState(""),
    [password, setPassword] = useState(""),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [showPassword, setShowPassword] = useState(false);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const r = await fetch("/api/v1/admin/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: user, password }),
      });
      const text = await r.text();
      const body = text ? JSON.parse(text) : {};
      if (!r.ok) {
        setError(
          body.message || "We could not sign you in. Check your credentials.",
        );
        return;
      }
      authenticated("cookie");
    } catch {
      setError("userHub is currently unavailable. Please try again.");
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="login-screen">
      <section className="login-story">
        <div className="story-glow story-glow-one" />
        <div className="story-glow story-glow-two" />
        <div className="login-wordmark">
          <span>uH</span>
          <div>
            userHub<small>Central identity platform</small>
          </div>
        </div>
        <div className="story-copy">
          <p className="story-kicker">SECURE ECOSYSTEM ACCESS</p>
          <h1>
            One identity.
            <br />
            Every product.
          </h1>
          <p>
            Manage users, applications, credentials and access from one
            authoritative platform.
          </p>
          <div className="story-features">
            <div>
              <ShieldCheck />
              <span>
                <b>Centralised security</b>
                <small>One trusted authentication layer</small>
              </span>
            </div>
            <div>
              <Users />
              <span>
                <b>Unified identities</b>
                <small>Consistent users across products</small>
              </span>
            </div>
            <div>
              <Boxes />
              <span>
                <b>Application control</b>
                <small>Scoped access for every service</small>
              </span>
            </div>
          </div>
        </div>
        <div className="story-foot">
          <span className="pulse-dot" />
          userHub services operational
        </div>
      </section>
      <section className="login-access">
        <form className="login-card login-card-new" onSubmit={submit}>
          <div className="secure-pill">
            <LockKeyhole />
            Protected administrator access
          </div>
          <div className="login-heading">
            <h2>Welcome back</h2>
            <p>Sign in to your userHub administration console.</p>
          </div>
          <label>
            Email or username
            <div className="login-input">
              <Users />
              <input
                autoFocus
                autoComplete="username"
                required
                placeholder="admin@example.com"
                value={user}
                onChange={(e) => setUser(e.target.value)}
              />
            </div>
          </label>
          <label>
            Password
            <div className="login-input">
              <LockKeyhole />
              <input
                required
                autoComplete="current-password"
                type={showPassword ? "text" : "password"}
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <button
                type="button"
                className="password-toggle"
                onClick={() => setShowPassword((v) => !v)}
              >
                {showPassword ? "Hide" : "Show"}
              </button>
            </div>
          </label>
          {error && (
            <div className="form-error" role="alert">
              {error}
            </div>
          )}
          <button className="login-submit" disabled={busy}>
            <span>{busy ? "Signing you in…" : "Sign in to userHub"}</span>
            <ChevronRight />
          </button>
          <p className="login-help">
            Access is restricted to authorised userHub administrators.
          </p>
        </form>
        <div className="login-meta">
          <span>HttpOnly session</span>
          <i /> <span>1-hour admin access</span>
          <i /> <span>TLS ready</span>
        </div>
      </section>
    </div>
  );
}
type CredentialResult = {
  application: ManagedApp;
  clientSecret: string;
  warning: string;
};
function CredentialReveal({
  result,
  title,
  done,
}: {
  result: CredentialResult;
  title: string;
  done: () => void;
}) {
  const [copied, setCopied] = useState<"id" | "secret" | "">(""),
    [acknowledged, setAcknowledged] = useState(false),
    [copyError, setCopyError] = useState("");
  const copy = async (value: string, field: "id" | "secret") => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(field);
      setCopyError("");
    } catch {
      setCopyError(
        "Copy was blocked by the browser. Select the value and copy it manually.",
      );
    }
  };
  return (
    <section
      className="modal credential-reveal"
      role="dialog"
      aria-modal="true"
      aria-labelledby="credential-title"
    >
      <div className="credential-success">
        <Check />
      </div>
      <p className="eyebrow">APPLICATION CREDENTIALS</p>
      <h2 id="credential-title">{title}</h2>
      <p className="credential-intro">
        Use these credentials in the new service’s backend configuration. Never
        place the client secret in frontend code.
      </p>
      <p className="warning-box">
        <b>Shown once:</b> {result.warning}
      </p>
      <div className="credential-field">
        <span>
          Client ID <small>Available later</small>
        </span>
        <div>
          <code>{result.application.clientId}</code>
          <button
            type="button"
            onClick={() => copy(result.application.clientId, "id")}
          >
            <Copy />
            {copied === "id" ? "Copied" : "Copy"}
          </button>
        </div>
      </div>
      <div className="credential-field secret">
        <span>
          Client secret <small>Will not be shown again</small>
        </span>
        <div>
          <code>{result.clientSecret}</code>
          <button
            type="button"
            onClick={() => copy(result.clientSecret, "secret")}
          >
            <Copy />
            {copied === "secret" ? "Copied" : "Copy"}
          </button>
        </div>
      </div>
      {copyError && <p className="form-error">{copyError}</p>}
      <label className="credential-ack">
        <input
          type="checkbox"
          checked={acknowledged}
          onChange={(e) => setAcknowledged(e.target.checked)}
        />
        <span>I have securely saved the client secret.</span>
      </label>
      <button className="primary wide" disabled={!acknowledged} onClick={done}>
        Finish and return to applications
      </button>
    </section>
  );
}
function CreateApplication({
  token,
  close,
  created,
}: {
  token: string;
  close: () => void;
  created: (a: ManagedApp) => void;
}) {
  const [f, setF] = useState({ name: "", code: "", description: "" }),
    [permissions, setPermissions] = useState<string[]>([
      "users:read",
      "users:create",
      "users:authenticate",
    ]),
    [result, setResult] = useState<CredentialResult | null>(null),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const options = [
    "users:read",
    "users:create",
    "users:update",
    "users:delete",
    "users:authenticate",
    "memberships:read",
    "memberships:create",
    "memberships:update",
  ];
  const toggle = (p: string) =>
    setPermissions((v) =>
      v.includes(p) ? v.filter((x) => x !== p) : [...v, p],
    );
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const r = await fetch("/api/v1/admin/applications", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ ...f, permissions }),
      });
      const text = await r.text();
      const body = text ? JSON.parse(text) : {};
      if (!r.ok) {
        setError(body.message || `Unable to create application (${r.status})`);
        return;
      }
      if (!body.application?.clientId || !body.clientSecret) {
        setError(
          "Application created, but credentials were not returned. Rotate the secret from application settings.",
        );
        return;
      }
      setResult(body);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to reach userHub");
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="overlay">
      {result ? (
        <CredentialReveal
          result={result}
          title={`${result.application.name} is ready`}
          done={() => created(result.application)}
        />
      ) : (
        <form className="modal" onSubmit={submit} role="dialog" aria-modal="true" aria-label="Add application">
          <div className="modal-head">
            <div>
              <p className="eyebrow">SERVICE REGISTRATION</p>
              <h2>Add application</h2>
            </div>
            <button type="button" className="icon-button" aria-label="Close add application" onClick={close}>
              <X />
            </button>
          </div>
          <div className="form-grid">
            <Field
              label="Application name"
              value={f.name}
              set={(v) => setF({ ...f, name: v })}
            />
            <Field
              label="Application code"
              value={f.code}
              set={(v) => setF({ ...f, code: v })}
            />
            <label className="full">
              Description
              <textarea
                value={f.description}
                onChange={(e) => setF({ ...f, description: e.target.value })}
              />
            </label>
          </div>
          <fieldset className="scope-picker">
            <legend>Granted permissions</legend>
            {options.map((p) => (
              <label key={p}>
                <input
                  type="checkbox"
                  checked={permissions.includes(p)}
                  onChange={() => toggle(p)}
                />
                {p}
              </label>
            ))}
          </fieldset>
          {error && <div className="form-error">{error}</div>}
          <div className="modal-actions">
            <button
              type="button"
              className="secondary"
              onClick={close}
              disabled={busy}
            >
              Cancel
            </button>
            <button className="primary" disabled={busy}>
              <Plus />
              {busy ? "Registering…" : "Register application"}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
function EditApplication({
  token,
  application,
  close,
  saved,
  deleted,
}: {
  token: string;
  application: ManagedApp;
  close: () => void;
  saved: (a: ManagedApp) => void;
  deleted: (id: string) => void;
}) {
  const [f, setF] = useState({
      name: application.name,
      description: application.description || "",
      status: application.status,
    }),
    [permissions, setPermissions] = useState<string[]>(application.permissions),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [confirmDelete, setConfirmDelete] = useState(false),
    [confirmRotate, setConfirmRotate] = useState(false),
    [credentials, setCredentials] = useState<CredentialResult | null>(null);
  const options = [
    "users:read",
    "users:create",
    "users:update",
    "users:delete",
    "users:authenticate",
    "memberships:read",
    "memberships:create",
    "memberships:update",
    `metadata:${application.code}:update`,
  ];
  const toggle = (p: string) =>
    setPermissions((v) =>
      v.includes(p) ? v.filter((x) => x !== p) : [...v, p],
    );
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const r = await fetch(`/api/v1/admin/applications/${application.id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ ...f, permissions }),
      });
      const text = await r.text();
      const body = text ? JSON.parse(text) : {};
      if (!r.ok) {
        setError(body.message || "Unable to update application");
        return;
      }
      saved(body);
    } catch {
      setError("Unable to reach userHub.");
    } finally {
      setBusy(false);
    }
  };
  const remove = async () => {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const r = await fetch(`/api/v1/admin/applications/${application.id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!r.ok) {
        const text = await r.text();
        const body = text ? JSON.parse(text) : {};
        setError(body.message || "Unable to delete application");
        return;
      }
      deleted(application.id);
    } catch {
      setError("Unable to reach userHub.");
    } finally {
      setBusy(false);
    }
  };
  const rotate = async () => {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const r = await fetch(
        `/api/v1/admin/applications/${application.id}/credentials/rotate`,
        { method: "POST", headers: { Authorization: `Bearer ${token}` } },
      );
      const text = await r.text();
      const body = text ? JSON.parse(text) : {};
      if (!r.ok) {
        setError(body.message || "Unable to rotate client secret");
        return;
      }
      setCredentials(body);
      setConfirmRotate(false);
    } catch {
      setError("Unable to reach userHub.");
    } finally {
      setBusy(false);
    }
  };
  return (
    <div
      className="overlay"
      onMouseDown={(e) =>
        !credentials && e.target === e.currentTarget && close()
      }
    >
      {credentials ? (
        <CredentialReveal
          result={credentials}
          title={`New secret for ${application.name}`}
          done={close}
        />
      ) : confirmRotate ? (
        <section
          className="modal delete-confirm"
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="rotate-title"
        >
          <div className="danger-icon credential-rotate-icon">
            <RefreshCw />
          </div>
          <p className="eyebrow">CREDENTIAL ROTATION</p>
          <h2 id="rotate-title">Generate a new client secret?</h2>
          <p>
            The current secret will stop working immediately. Update the{" "}
            {application.name} backend with the new secret after copying it.
          </p>
          {error && (
            <div className="form-error" role="alert">
              {error}
            </div>
          )}
          <div className="modal-actions">
            <button
              type="button"
              className="secondary"
              onClick={() => {
                setConfirmRotate(false);
                setError("");
              }}
              disabled={busy}
            >
              Cancel
            </button>
            <button
              type="button"
              className="primary"
              onClick={rotate}
              disabled={busy}
            >
              <RefreshCw />
              {busy ? "Rotating…" : "Rotate secret"}
            </button>
          </div>
        </section>
      ) : confirmDelete ? (
        <section
          className="modal delete-confirm"
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="delete-app-title"
        >
          <div className="danger-icon">
            <Trash2 />
          </div>
          <p className="eyebrow">PERMANENT ADMIN ACTION</p>
          <h2 id="delete-app-title">Delete {application.name}?</h2>
          <p>
            It will disappear from userHub immediately. Its client credentials
            and active user sessions will be revoked, while historical identity
            records are retained for audit purposes.
          </p>
          {error && (
            <div className="form-error" role="alert">
              {error}
            </div>
          )}
          <div className="modal-actions">
            <button
              type="button"
              className="secondary"
              onClick={() => {
                setConfirmDelete(false);
                setError("");
              }}
              disabled={busy}
            >
              Keep application
            </button>
            <button
              type="button"
              className="danger danger-solid"
              onClick={remove}
              disabled={busy}
            >
              <Trash2 />
              {busy ? "Deleting…" : "Delete application"}
            </button>
          </div>
        </section>
      ) : (
        <form className="modal" onSubmit={submit} role="dialog" aria-modal="true" aria-label={`Edit ${application.name}`}>
          <div className="modal-head">
            <div>
              <p className="eyebrow">APPLICATION SETTINGS</p>
              <h2>Edit {application.name}</h2>
            </div>
            <button type="button" className="icon-button" aria-label="Close application settings" onClick={close}>
              <X />
            </button>
          </div>
          <div className="credential-management">
            <div>
              <span>Client ID</span>
              <code>{application.clientId}</code>
              <small>The client secret is hidden after creation.</small>
            </div>
            <button
              type="button"
              className="secondary"
              onClick={() => setConfirmRotate(true)}
            >
              <RefreshCw />
              Rotate secret
            </button>
          </div>
          <div className="form-grid">
            <Field
              label="Application name"
              value={f.name}
              set={(v) => setF({ ...f, name: v })}
            />
            <label>
              Status
              <select
                value={f.status}
                onChange={(e) => setF({ ...f, status: e.target.value })}
              >
                <option value="ACTIVE">Active</option>
                <option value="DISABLED">Disabled</option>
              </select>
            </label>
            <label className="full">
              Description
              <textarea
                value={f.description}
                onChange={(e) => setF({ ...f, description: e.target.value })}
              />
            </label>
          </div>
          <fieldset className="scope-picker">
            <legend>Granted permissions</legend>
            {options.map((p) => (
              <label key={p}>
                <input
                  type="checkbox"
                  checked={permissions.includes(p)}
                  onChange={() => toggle(p)}
                />
                {p}
              </label>
            ))}
          </fieldset>
          {error && (
            <div className="form-error" role="alert">
              {error}
            </div>
          )}
          <div className="edit-footer">
            <button
              type="button"
              className="delete-link"
              onClick={() => setConfirmDelete(true)}
            >
              <Trash2 />
              Delete application
            </button>
            <div className="modal-actions">
              <button type="button" className="secondary" onClick={close}>
                Cancel
              </button>
              <button className="primary" disabled={busy}>
                {busy ? "Saving…" : "Save changes"}
              </button>
            </div>
          </div>
        </form>
      )}
    </div>
  );
}
function Security() {
  return (
    <>
      <Head
        eye="PLATFORM PROTECTION"
        title="Security"
        copy="Authentication controls protecting identities and service access."
      />
      <section className="security-list">
        <SecurityRow
          icon={<LockKeyhole />}
          title="Service authentication"
          copy="RSA-signed bearer tokens with issuer, audience, signature and expiry validation."
        />
        <SecurityRow
          icon={<ShieldCheck />}
          title="Credential protection"
          copy="User and client secrets are stored separately using BCrypt cost 12."
        />
        <SecurityRow
          icon={<Activity />}
          title="Login protection"
          copy="Five failed attempts trigger a configurable 15-minute account lock."
        />
      </section>
    </>
  );
}
function SecurityRow({
  icon,
  title,
  copy,
}: {
  icon: React.ReactNode;
  title: string;
  copy: string;
}) {
  return (
    <article>
      {icon}
      <div>
        <h3>{title}</h3>
        <p>{copy}</p>
      </div>
      <span>ENFORCED</span>
    </article>
  );
}
function Audit({ token }: { token: string }) {
  const empty = { query: "", actionType: "", from: "", to: "" };
  const [events, setEvents] = useState<AuditEvent[]>([]),
    [loading, setLoading] = useState(true),
    [error, setError] = useState(""),
    [expanded, setExpanded] = useState<string | null>(null),
    [filters, setFilters] = useState(empty),
    [applied, setApplied] = useState(empty),
    [total, setTotal] = useState(0);
  useEffect(() => {
    setLoading(true);
    setError("");
    const params = new URLSearchParams({ size: "100" });
    if (applied.query) params.set("query", applied.query);
    if (applied.actionType) params.set("actionType", applied.actionType);
    if (applied.from) params.set("from", `${applied.from}T00:00:00Z`);
    if (applied.to) params.set("to", `${applied.to}T23:59:59.999Z`);
    fetch(`/api/v1/admin/audit-events?${params}`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then(async (r) => {
        const body = await r.json();
        if (!r.ok)
          throw new Error(body.message || "Unable to load audit activity");
        return body;
      })
      .then((body) => {
        setEvents(body.content || []);
        setTotal(body.totalElements || 0);
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [token, applied]);
  const label = (value: string) =>
    value
      .replace(/([a-z])([A-Z])/g, "$1 $2")
      .replaceAll("_", " ")
      .toLowerCase()
      .replace(/\b\w/g, (x) => x.toUpperCase());
  const value = (v: unknown) =>
    v == null
      ? "—"
      : Array.isArray(v)
        ? v.join(", ")
        : v && typeof v === "object"
          ? JSON.stringify(v)
          : String(v);
  const apply = (e: React.FormEvent) => {
    e.preventDefault();
    setExpanded(null);
    setApplied({ ...filters });
  };
  const clear = () => {
    setFilters(empty);
    setApplied(empty);
    setExpanded(null);
  };
  return (
    <>
      <Head
        eye="SECURITY TIMELINE"
        title="Audit activity"
        copy="Search and filter administrative and security-sensitive events across userHub."
      />
      <form className="audit-filters panel" onSubmit={apply}>
        <div className="audit-search">
          <Search />
          <input
            aria-label="Search audit activity"
            placeholder="Search email, phone, actor, application or event"
            value={filters.query}
            onChange={(e) => setFilters({ ...filters, query: e.target.value })}
          />
        </div>
        <label>
          Action
          <select
            value={filters.actionType}
            onChange={(e) =>
              setFilters({ ...filters, actionType: e.target.value })
            }
          >
            <option value="">All actions</option>
            <option value="CREATED">Created</option>
            <option value="UPDATED">Updated</option>
            <option value="DELETED">Deleted</option>
            <option value="SIGNED_IN">Signed in</option>
            <option value="SIGNED_OUT">Signed out</option>
            <option value="LOGIN_FAILED">Failed login</option>
            <option value="UNKNOWN_USER">Unknown user</option>
            <option value="COOL_OFF">Cool-off</option>
            <option value="CREDENTIAL">Credentials</option>
          </select>
        </label>
        <label>
          From
          <input
            type="date"
            value={filters.from}
            onChange={(e) => setFilters({ ...filters, from: e.target.value })}
          />
        </label>
        <label>
          To
          <input
            type="date"
            min={filters.from || undefined}
            value={filters.to}
            onChange={(e) => setFilters({ ...filters, to: e.target.value })}
          />
        </label>
        <button className="primary" type="submit">
          <Search />
          Apply
        </button>
        <button className="secondary" type="button" onClick={clear}>
          Clear
        </button>
      </form>
      <div className="audit-result-count">
        {loading
          ? "Searching…"
          : `${total} event${total === 1 ? "" : "s"} found`}
      </div>
      <section className="panel audit-panel">
        {loading ? (
          <div className="audit-message">Loading activity…</div>
        ) : error ? (
          <div className="audit-message error-text">{error}</div>
        ) : !events.length ? (
          <div className="empty-state">
            <Search />
            <h3>No matching audit events</h3>
            <p>Adjust or clear the search filters.</p>
          </div>
        ) : (
          <div className="audit-list">
            {events.map((e) => {
              const open = expanded === e.id;
              const changes =
                e.context.changes &&
                typeof e.context.changes === "object" &&
                !Array.isArray(e.context.changes)
                  ? (e.context.changes as Record<
                      string,
                      { before: unknown; after: unknown }
                    >)
                  : {};
              return (
                <article key={e.id}>
                  <button
                    className="audit-summary"
                    aria-expanded={open}
                    onClick={() => setExpanded(open ? null : e.id)}
                  >
                    <div className="audit-marker">
                      <Activity />
                    </div>
                    <div className="audit-copy">
                      <div>
                        <h3>{label(e.eventType)}</h3>
                        <time>
                          {new Date(e.occurredAt).toLocaleString("en-ZA", {
                            dateStyle: "medium",
                            timeStyle: "short",
                          })}
                        </time>
                      </div>
                      <p>
                        {String(
                          e.context.message ||
                            e.context.applicationName ||
                            e.context.username ||
                            e.context.applicationCode ||
                            "userHub security event",
                        )}
                      </p>
                      <small>
                        Actor: <b>{e.actor}</b> · Source:{" "}
                        {e.sourceApplication || "userHub"} · Correlation:{" "}
                        {e.correlationId.slice(0, 12)}…
                      </small>
                    </div>
                    <ChevronRight
                      className={open ? "audit-chevron open" : "audit-chevron"}
                    />
                  </button>
                  {open && (
                    <div className="audit-details">
                      {Object.keys(changes).length > 0 && (
                        <section className="change-set">
                          <h4>What changed</h4>
                          <div className="change-head">
                            <span>Field</span>
                            <span>Before</span>
                            <span>After</span>
                          </div>
                          {Object.entries(changes).map(([field, change]) => (
                            <div className="change-row" key={field}>
                              <b>{label(field)}</b>
                              <del>{value(change.before)}</del>
                              <ins>{value(change.after)}</ins>
                            </div>
                          ))}
                        </section>
                      )}
                      <dl>
                        <div>
                          <dt>Event type</dt>
                          <dd>{e.eventType}</dd>
                        </div>
                        <div>
                          <dt>Occurred at</dt>
                          <dd>{new Date(e.occurredAt).toISOString()}</dd>
                        </div>
                        <div>
                          <dt>Actor</dt>
                          <dd>{e.actor}</dd>
                        </div>
                        <div>
                          <dt>Source application</dt>
                          <dd>{e.sourceApplication || "—"}</dd>
                        </div>
                        <div>
                          <dt>Target user</dt>
                          <dd>{e.targetUserId || "—"}</dd>
                        </div>
                        <div>
                          <dt>Source IP</dt>
                          <dd>{e.sourceIp || "—"}</dd>
                        </div>
                        <div className="full">
                          <dt>Correlation ID</dt>
                          <dd>{e.correlationId}</dd>
                        </div>
                        <div className="full">
                          <dt>Event ID</dt>
                          <dd>{e.id}</dd>
                        </div>
                        {Object.entries(e.context)
                          .filter(([key]) => key !== "changes")
                          .map(([key, val]) => (
                            <div key={key}>
                              <dt>{label(key)}</dt>
                              <dd>{value(val)}</dd>
                            </div>
                          ))}
                      </dl>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>
    </>
  );
}
function Create({
  token,
  close,
  save,
}: {
  token: string;
  close: () => void;
  save: (u: User) => void;
}) {
  const [f, setF] = useState({
      firstName: "",
      lastName: "",
      username: "",
      email: "",
      password: "",
      originApplication: "invoiceZen",
    }),
    [apps, setApps] = useState<ManagedApp[]>([]),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  useEffect(() => {
    fetch("/api/v1/admin/applications", {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((items: ManagedApp[]) => {
        setApps(items);
        if (items.length && !items.some((a) => a.code === f.originApplication))
          setF((v) => ({ ...v, originApplication: items[0].code }));
      })
      .catch(() => setError("Unable to load applications"));
  }, [token]);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const { originApplication, ...details } = f;
      const r = await fetch("/api/v1/users", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          ...details,
          applicationCode: originApplication,
          temporaryPassword: true,
        }),
      });
      const text = await r.text();
      const body = text ? JSON.parse(text) : {};
      if (!r.ok) {
        setError(body.message || "Unable to create user");
        return;
      }
      save(body);
    } catch {
      setError("Unable to reach userHub");
    } finally {
      setBusy(false);
    }
  };
  return (
    <div
      className="overlay"
      onMouseDown={(e) => e.target === e.currentTarget && close()}
    >
      <form className="modal" onSubmit={submit} role="dialog" aria-modal="true" aria-label="Create user">
        <div className="modal-head">
          <div>
            <p className="eyebrow">NEW IDENTITY</p>
            <h2>Create user</h2>
          </div>
          <button
            type="button"
            className="icon-button"
            aria-label="Close"
            onClick={close}
          >
            <X />
          </button>
        </div>
        <div className="form-grid">
          <Field
            label="First name"
            value={f.firstName}
            set={(v) => setF({ ...f, firstName: v })}
          />
          <Field
            label="Last name"
            value={f.lastName}
            set={(v) => setF({ ...f, lastName: v })}
          />
          <Field
            label="Username"
            value={f.username}
            set={(v) => setF({ ...f, username: v })}
          />
          <Field
            label="Email"
            type="email"
            value={f.email}
            set={(v) => setF({ ...f, email: v })}
          />
          <label className="full">
            Temporary password
            <input
              required
              minLength={12}
              maxLength={128}
              type="password"
              autoComplete="new-password"
              value={f.password}
              onChange={(e) => setF({ ...f, password: e.target.value })}
            />
            <small>
              Minimum 12 characters. The user must replace it after signing in.
            </small>
          </label>
          <label className="full">
            Application
            <select
              required
              value={f.originApplication}
              onChange={(e) =>
                setF({ ...f, originApplication: e.target.value })
              }
            >
              {apps.map((a) => (
                <option value={a.code} key={a.id}>
                  {a.name}
                </option>
              ))}
            </select>
          </label>
        </div>
        <p className="form-note">
          <LockKeyhole /> userHub stores only a BCrypt hash of this temporary
          password. The application will receive a password-change-required flag
          after login.
        </p>
        {error && (
          <div className="form-error" role="alert">
            {error}
          </div>
        )}
        <div className="modal-actions">
          <button
            type="button"
            className="secondary"
            onClick={close}
            disabled={busy}
          >
            Cancel
          </button>
          <button className="primary" disabled={busy}>
            <Plus />
            {busy ? "Creating…" : "Create identity"}
          </button>
        </div>
      </form>
    </div>
  );
}
function Field({
  label,
  value,
  set,
  type = "text",
}: {
  label: string;
  value: string;
  set: (v: string) => void;
  type?: string;
}) {
  return (
    <label>
      {label}
      <input
        required
        type={type}
        value={value}
        onChange={(e) => set(e.target.value)}
      />
    </label>
  );
}
function AuthGate() {
  const [token, setToken] = useState<string | null>(null),
    [checking, setChecking] = useState(true);
  useEffect(() => {
    fetch("/api/v1/admin/auth/me")
      .then((r) => setToken(r.ok ? "cookie" : ""))
      .catch(() => setToken(""))
      .finally(() => setChecking(false));
  }, []);
  const resetSession = useCallback(() => {
    window.history.replaceState({}, "", "/");
    setToken("");
  }, []);
  const signingOut = useRef(false);
  const signOut = useCallback(async () => {
    if (signingOut.current) return;
    signingOut.current = true;
    try {
      await fetch("/api/v1/admin/auth/logout", { method: "POST" });
    } catch {
      // Return to sign-in even if the server session has already expired.
    } finally {
      endIdleSession();
      resetSession();
      signingOut.current = false;
    }
  }, [resetSession]);
  const authenticated = (value: string) => {
    startIdleSession();
    window.history.replaceState({}, "", "/");
    setToken(value);
  };
  if (checking)
    return (
      <div className="login-screen">
        <section className="login-access">
          <div className="login-card">Opening userHub…</div>
        </section>
      </div>
    );
  if (!token) return <AdminLogin authenticated={authenticated} />;
  return <>
    <App signOut={signOut} />
    <IdleSession onSignOut={signOut} onOtherTabSignOut={resetSession} />
  </>;
}
function Drawer({
  user,
  close,
  toggle,
}: {
  user: User;
  close: () => void;
  toggle: () => Promise<void>;
}) {
  const [busy, setBusy] = useState(false);
  const action = async () => {
    if (busy) return;
    setBusy(true);
    await toggle();
    setBusy(false);
  };
  return (
    <div
      className="drawer-wrap"
      onMouseDown={(e) => e.target === e.currentTarget && close()}
    >
      <aside className="drawer" role="dialog" aria-modal="true" aria-label="User profile">
        <div className="modal-head">
          <div>
            <p className="eyebrow">IDENTITY PROFILE</p>
            <h2>
              {user.firstName || user.username} {user.lastName}
            </h2>
          </div>
          <button className="icon-button" aria-label="Close user profile" onClick={close}>
            <X />
          </button>
        </div>
        <div className="profile-avatar">
          {(user.firstName?.[0] || user.username[0]).toUpperCase()}
          {user.lastName?.[0]?.toUpperCase()}
        </div>
        <dl className="details">
          <div>
            <dt>Username</dt>
            <dd>@{user.username}</dd>
          </div>
          <div>
            <dt>Email</dt>
            <dd>{user.email}</dd>
          </div>
          <div>
            <dt>Global status</dt>
            <dd>
              <i className={`status ${user.status.toLowerCase()}`}>
                {user.status}
              </i>
            </dd>
          </div>
          <div>
            <dt>Origin application</dt>
            <dd>{user.originApplication}</dd>
          </div>
          <div>
            <dt>Immutable ID</dt>
            <dd className="mono">{user.id}</dd>
          </div>
        </dl>
        <h3>Application memberships</h3>
        <div className="membership">
          <Boxes />
          <div>
            <b>{user.originApplication}</b>
            <small>
              {user.status === "ACTIVE"
                ? "Access allowed"
                : "Access blocked globally"}
            </small>
          </div>
          <i className={`status ${user.status.toLowerCase()}`}>
            {user.status === "ACTIVE" ? "ACTIVE" : "BLOCKED"}
          </i>
        </div>
        <button
          className={user.status === "ACTIVE" ? "danger wide" : "primary wide"}
          onClick={action}
          disabled={busy}
        >
          {busy
            ? "Updating…"
            : user.status === "ACTIVE"
              ? "Disable user"
              : "Enable user"}
        </button>
      </aside>
    </div>
  );
}
createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <AuthGate />
  </React.StrictMode>,
);
