import { http, HttpResponse } from "msw";

export interface TodoItem {
  id: number;
  text: string;
}

// In-memory store (persists for the lifetime of the browser session)
let todos: TodoItem[] = [
  { id: 1, text: "Entered Todo 1" },
  { id: 2, text: "Entered Todo 2" },
  { id: 3, text: "Entered Todo 3" },
];
let nextId = 4;

const getRandomDelay = () =>
  Math.floor(Math.random() * (3000 - 2000 + 1)) + 2000;

export const handlers = [
  // GET /api/todos — return all todos
  http.get("/api/todos", async () => {
    if (Math.random() < 0.5) {
      return HttpResponse.json(
        { error: "Getting todos failed" },
        { status: 400 },
      );
    }

    await new Promise((resolve) => setTimeout(resolve, getRandomDelay()));
    return HttpResponse.json(todos);
  }),

  // POST /api/todos — accept { text }, return new todo with unique id
  http.post("/api/todos", async ({ request }) => {
    if (Math.random() < 0.5) {
      return HttpResponse.json(
        { error: "Posting todos failed" },
        { status: 400 },
      );
    }

    const body = (await request.json()) as { text: string };

    if (!body?.text?.trim()) {
      return HttpResponse.json({ error: "Text is required" }, { status: 400 });
    }

    await new Promise((resolve) => setTimeout(resolve, getRandomDelay()));

    const newTodo: TodoItem = {
      id: nextId++,
      text: body.text.trim(),
    };

    todos.push(newTodo);

    return HttpResponse.json(newTodo, { status: 201 });
  }),

  // DELETE /api/todos/:id — remove todo by id
  http.delete("/api/todos/:id", async ({ params }) => {
    if (Math.random() < 0.5) {
      return HttpResponse.json(
        { error: "Deleting todos failed" },
        { status: 400 },
      );
    }
    const id = Number(params.id);
    const exists = todos.some((t) => t.id === id);

    if (!exists) {
      return HttpResponse.json({ error: "Todo not found" }, { status: 404 });
    }

    await new Promise((resolve) => setTimeout(resolve, getRandomDelay()));

    todos = todos.filter((t) => t.id !== id);

    return HttpResponse.json({ success: true });
  }),
];
