import React, { useState, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import toast, { Toaster } from "react-hot-toast";

import Input from "../../components/Input/Input";
import Todo from "./Todo";
import { fetchTodos, createTodo, deleteTodo } from "../../services/todoApi";
import { type TodoItem } from "../../mocks/handlers";
import styles from "./Todoapp.module.css";

const TodoApp: React.FC = () => {
  const [inputValue, setInputValue] = useState("");
  const [searchValue, setSearchValue] = useState("");
  const queryClient = useQueryClient();

  const trimmedInput = inputValue.trim();

  const {
    data: todos,
    isPending: isQueryPending,
    isRefetching: isQueryRefetching,
    error: queryError,
  } = useQuery({
    queryKey: ["todos"],
    queryFn: fetchTodos,
  });
  const { mutate: createTodoMutate, isPending: isCreatePending } = useMutation({
    mutationFn: (newTodo: string) => {
      return createTodo(newTodo);
    },
    onMutate: async (newTodo) => {
      // Line 1: Cancel old fetches
      await queryClient.cancelQueries({ queryKey: ["todos"] });

      // Line 2: Save snapshot
      const previousTodos = queryClient.getQueryData(["todos"]);
      // Now previousTodos = [{ id: 1, title: "Buy milk" }]

      // Update cache with new todo
      queryClient.setQueryData(["todos"], (old: TodoItem[]) => [
        ...old,
        { id: Math.random(), text: newTodo },
      ]);
      // Cache = [{ id: 1, title: "Buy milk" }, { id: xxx, title: "Walk dog" }]

      // Line 3: Return snapshot
      return previousTodos; // ← Becomes context
    },
    onError: (error, variables, context) => {
      toast.error("Error creating todo");
      // Line 4: Use context to rollback
      if (context) {
        // context = previousTodos from onMutate
        queryClient.setQueryData(["todos"], context);
        // Cache = [{ id: 1, title: "Buy milk" }]  ← Back to original!
      }
    },
    onSuccess: () => {
      // THIS IS CRITICAL! Tell React Query to refetch
      queryClient.invalidateQueries({ queryKey: ["todos"] });
      setInputValue("");
      toast.success("Todo created successfully!");
    },
  });
  const { mutate: deleteTodoMutate } = useMutation({
    mutationFn: (id: number) => {
      return deleteTodo(id);
    },
    onMutate: async (id) => {
      // Line 1: Cancel old fetches
      await queryClient.cancelQueries({ queryKey: ["todos"] });

      // Line 2: Save snapshot
      const previousTodos = queryClient.getQueryData(["todos"]);
      // Now previousTodos = [{ id: 1, title: "Buy milk" }]

      // Update cache with new todo
      queryClient.setQueryData(["todos"], (old: TodoItem[]) =>
        old.filter((t) => t.id !== id),
      );
      // Cache = [{ id: 1, title: "Buy milk" }, { id: xxx, title: "Walk dog" }]

      // Line 3: Return snapshot
      return previousTodos; // ← Becomes context
    },
    onError: (error, variables, context) => {
      toast.error("Error deleting todo");
      // Line 4: Use context to rollback
      if (context) {
        // context = previousTodos from onMutate
        queryClient.setQueryData(["todos"], context);
        // Cache = [{ id: 1, title: "Buy milk" }]  ← Back to original!
      }
    },
    onSuccess: () => {
      // THIS IS CRITICAL! Tell React Query to refetch
      queryClient.invalidateQueries({ queryKey: ["todos"] });
      toast.success("Todo deleted successfully!");
    },
  });

  const filteredTodos = useMemo(() => {
    const q = searchValue.trim().toLowerCase();
    if (!q) return todos;
    return todos?.filter((t) => t.text.toLowerCase().includes(q));
  }, [todos, searchValue]);

  return (
    <div className={styles.wrapper}>
      <div className={styles.card}>
        {/* Header */}
        <div className={styles.header}>
          <h1 className={styles.title}>
            My <span>Todos</span>
          </h1>
          <p className={styles.subtitle}>Stay organised, get things done.</p>
        </div>

        <div className={styles.divider} />

        {/* Search */}
        <Input
          value={searchValue}
          onChange={(e) => setSearchValue(e.target.value)}
          placeholder="🔍  Search todos..."
        />

        {/* Add todo row */}
        <div className={styles.inputRow}>
          <div className={styles.inputWrap}>
            <Input
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder="What needs to be done?"
              onKeyDown={(e: React.KeyboardEvent<HTMLInputElement>) => {
                if (e.key === "Enter") {
                  if (isCreatePending || !trimmedInput) return;

                  createTodoMutate(trimmedInput);
                }
              }}
            />
          </div>
          <button
            className={styles.submitBtn}
            onClick={() => {
              if (isCreatePending || !trimmedInput) return;

              createTodoMutate(trimmedInput);
            }}
            disabled={isCreatePending || !trimmedInput}
          >
            Add
          </button>
        </div>

        {/* Error */}
        {queryError && (
          <p className={styles.errorMsg}>
            {queryError?.message || "Error occurred. Please try again later."}
          </p>
        )}

        <div className={styles.divider} />

        {/* Count */}
        {todos && todos.length > 0 && (
          <span className={styles.count}>
            {filteredTodos?.length} of {todos.length} tasks
          </span>
        )}

        {/* Todo list */}
        <div className={styles.todoList}>
          {isQueryPending && <p className={styles.empty}>Loading todos...</p>}
          {isQueryRefetching && (
            <p className={styles.empty}>Syncing todos...</p>
          )}
          {filteredTodos?.length === 0 && (
            <p className={styles.empty}>
              {searchValue
                ? "No matching todos."
                : "Nothing here yet — add a task above!"}
            </p>
          )}
          {filteredTodos?.map((todo) => (
            <Todo
              key={todo.id}
              id={todo.id}
              text={todo.text}
              onDelete={deleteTodoMutate}
            />
          ))}
        </div>
      </div>

      <Toaster position="top-right" />
    </div>
  );
};

export default TodoApp;
