import React, { useState, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";

import Input from "../../components/Input/Input";
import Todo from "./Todo";
import { fetchTodos, createTodo, deleteTodo } from "../../services/todoApi";
import styles from "./Todoapp.module.css";

const TodoApp: React.FC = () => {
  const [inputValue, setInputValue] = useState("");
  const [searchValue, setSearchValue] = useState("");
  const queryClient = useQueryClient();

  const trimmedInput = inputValue.trim();

  const {
    data: todos,
    status,
    isRefetching,
  } = useQuery({
    queryKey: ["todos"],
    queryFn: fetchTodos,
  });
  const { mutate: createTodoMutate, isError: isCreateError } = useMutation({
    mutationFn: (newTodo: string) => {
      return createTodo(newTodo);
    },
    onError: (error) => {
      console.error("Failed to create todo:", error);
    },
    onSuccess: () => {
      // THIS IS CRITICAL! Tell React Query to refetch
      queryClient.invalidateQueries({ queryKey: ["todos"] });
      setInputValue("");
    },
  });
  const { mutate: deleteTodoMutate, isError: isDeleteError } = useMutation({
    mutationFn: (id: number) => {
      return deleteTodo(id);
    },
    onError: (error) => {
      console.error("Failed to delete todo:", error);
    },
    onSuccess: () => {
      // THIS IS CRITICAL! Tell React Query to refetch
      queryClient.invalidateQueries({ queryKey: ["todos"] });
    },
  });

  console.log(todos, status);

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
                if (e.key === "Enter") createTodoMutate(trimmedInput);
              }}
            />
          </div>
          <button
            className={styles.submitBtn}
            onClick={() => createTodoMutate(trimmedInput)}
          >
            Add
          </button>
        </div>

        {/* Error */}
        {(status === "error" || isCreateError || isDeleteError) && (
          <p className={styles.errorMsg}>
            {"Error occurred. Please try again later."}
          </p>
        )}

        <div className={styles.divider} />

        {/* Count */}
        {status === "success" && todos.length > 0 && (
          <span className={styles.count}>
            {filteredTodos?.length} of {todos.length} tasks
          </span>
        )}

        {/* Todo list */}
        <div className={styles.todoList}>
          {status === "pending" && <p className={styles.empty}>Loading...</p>}
          {isRefetching && <p className={styles.empty}>Updating todos...</p>}
          {status === "success" && filteredTodos?.length === 0 && (
            <p className={styles.empty}>
              {searchValue
                ? "No matching todos."
                : "Nothing here yet — add a task above!"}
            </p>
          )}
          {status === "success" &&
            filteredTodos?.map((todo) => (
              <Todo
                key={todo.id}
                id={todo.id}
                text={todo.text}
                onDelete={deleteTodoMutate}
              />
            ))}
        </div>
      </div>
    </div>
  );
};

export default TodoApp;
