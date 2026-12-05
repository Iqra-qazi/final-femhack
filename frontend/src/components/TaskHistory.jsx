import { getTaskImageUrl } from "../api/client.js";

export default function TaskHistory({ tasks = [] }) {
  const taskList = Array.isArray(tasks) ? tasks : [];
  if (!taskList.some(Boolean)) {
    return <p className="empty-history">Your completed tasks will appear here.</p>;
  }

  return (
    <ul className="history-list">
      {taskList.map((task) => (
        <li className="history-item" key={task._id}>
          {task.imagePath && (
            <img className="history-item__image" src={getTaskImageUrl(task.imagePath)} alt="" />
          )}
          <div className="history-item__body">
            <p className="history-item__input">{task.input}</p>
            <p className="history-item__result">{task.result}</p>
            <time className="history-item__date" dateTime={task.createdAt}>
              {new Date(task.createdAt).toLocaleString()}
            </time>
          </div>
        </li>
      ))}
    </ul>
  );
}
