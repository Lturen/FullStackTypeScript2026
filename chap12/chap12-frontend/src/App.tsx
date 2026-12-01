import { useCallback, useEffect, useState } from "react";
import { api, fetchCurrentUser, logout, Post, refresh, User } from "./api";
import AuthForm from "./components/AuthForm";
import PostForm from "./components/PostForm";
import PostList from "./components/PostList";

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);
  const [posts, setPosts] = useState<Post[]>([]);
  const [myPosts, setMyPosts] = useState<Post[]>([]);
  const [error, setError] = useState("");

  const run = useCallback(async (action: () => Promise<unknown>) => {
    setError("");
    try {
      await action();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Tuntematon virhe");
    }
  }, []);

  const loadPosts = useCallback(async () => {
    setPosts(await api<Post[]>("/posts"));
    setMyPosts(user ? await api<Post[]>("/posts/mine") : []);
  }, [user]);

  // Sivun latautuessa palautetaan istunto evästeen avulla
  useEffect(() => {
    run(async () => {
      if (await refresh()) setUser(await fetchCurrentUser());
    }).finally(() => setReady(true));
  }, [run]);

  useEffect(() => {
    if (ready) run(loadPosts);
  }, [ready, loadPosts, run]);

  const changePost = (method: "PATCH" | "DELETE", id: number, body?: unknown) =>
    run(async () => {
      await api(`/posts/${id}`, method, body);
      await loadPosts();
    });

  if (!ready) return <main>Ladataan…</main>;

  const actions = {
    user,
    onTogglePublished: (post: Post) =>
      changePost("PATCH", post.id, { published: !post.published }),
    onDelete: (post: Post) => {
      if (confirm(`Poistetaanko "${post.title}"?`)) {
        changePost("DELETE", post.id);
      }
    },
  };

  return (
    <main>
      <header>
        <h1>Postaukset</h1>
        {user && (
          <div>
            <span>
              {user.username} ({user.role})
            </span>{" "}
            <button
              onClick={() =>
                run(async () => {
                  await logout();
                  setUser(null);
                })
              }
            >
              Kirjaudu ulos
            </button>
          </div>
        )}
      </header>

      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}

      {user ? (
        <>
          <PostForm onCreated={() => run(loadPosts)} />
          <PostList
            title="Omat postaukset"
            posts={myPosts}
            empty="Sinulla ei ole vielä postauksia."
            {...actions}
          />
        </>
      ) : (
        <AuthForm onLogin={setUser} />
      )}

      <PostList
        title="Julkaistut"
        posts={posts}
        empty="Ei julkaistuja postauksia."
        {...actions}
      />
    </main>
  );
}
