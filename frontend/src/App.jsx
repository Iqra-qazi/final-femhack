import { useEffect, useState } from "react";
import { getTasks, healthCheck, runTask } from "./api/client.js";
import ErrorBanner from "./components/ErrorBanner.jsx";
import Loader from "./components/Loader.jsx";
import ResultView from "./components/ResultView.jsx";
import TaskHistory from "./components/TaskHistory.jsx";
import TaskForm from "./components/TaskForm.jsx";

export default function App() {
  const [backendConnected, setBackendConnected] = useState(false);
  const [loading, setLoading] = useState(false);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [tasks, setTasks] = useState([]);
  const [result, setResult] = useState("");
  const [error, setError] = useState("");
  const taskCount = Array.isArray(tasks) ? tasks.reduce((count) => count + 1, 0) : 0;

  useEffect(() => {
    let active = true;
    healthCheck()
      .then(() => {
        if (active) {
          setBackendConnected(true);
          getTasks()
            .then((savedTasks) => {
              if (active) setTasks(savedTasks);
            })
            .catch((historyError) => {
              if (active) setError(historyError.message);
            })
            .finally(() => {
              if (active) setHistoryLoading(false);
            });
        }
      })
      .catch(() => {
        if (active) {
          setBackendConnected(false);
          setHistoryLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, []);

  async function handleSubmit(input, imageFile) {
    setLoading(true);
    setError("");
    setResult("");
    try {
      const response = await runTask(input, imageFile);
      setResult(response.result);
      try {
        setTasks(await getTasks());
      } catch {
        setError("Task completed, but the history could not be refreshed.");
      }
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="page-shell">
      <header className="topbar">
        <a className="brand" href="/" aria-label="Task Runner home">
          <span className="brand__mark" aria-hidden="true">T</span>
          <span>Task Runner</span>
        </a>
        <div className={`connection-status${backendConnected ? " is-connected" : ""}`} role="status" aria-live="polite">
          <span className="connection-status__dot" aria-hidden="true" />
          Backend {backendConnected ? "connected" : "not connected"}
        </div>
      </header>

      <section className="hero">
        <span className="hero__eyebrow">A clear space to get things done</span>
        <h1>What can I help<br className="desktop-break" /> you with?</h1>
        <p>Share what you need, and your task will be handled in one place.</p>
      </section>

      <section className="workspace-card" aria-label="Task workspace">
        <TaskForm loading={loading} onSubmit={handleSubmit} />
        <ErrorBanner message={error} />
        <ResultView result={result} />
      </section>

      <section className="history-section" aria-labelledby="history-title">
        <div className="history-heading">
          <div>
            <span className="section-heading__eyebrow">Saved locally</span>
            <h2 id="history-title">Recent tasks</h2>
          </div>
          <span className="history-count">{taskCount} {taskCount === 1 ? "task" : "tasks"}</span>
        </div>
        {historyLoading ? <Loader label="Loading history..." /> : <TaskHistory tasks={tasks} />}
      </section>

      <footer className="page-footer">Your request is sent securely to your configured backend.</footer>
    </main>
  );
}
