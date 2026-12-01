import { Post, User } from "../api";

interface Props {
  title: string;
  empty: string;
  posts: Post[];
  user: User | null;
  onTogglePublished: (post: Post) => void;
  onDelete: (post: Post) => void;
}

export default function PostList(props: Props) {
  const { title, empty, posts, user, onTogglePublished, onDelete } = props;

  return (
    <section>
      <h2>{title}</h2>
      {posts.length === 0 && <p>{empty}</p>}
      {posts.map((post) => (
        <article key={post.id}>
          <h3>{post.title}</h3>
          <small>
            {post.author.username} ·{" "}
            {/* API palauttaa UTC-ajan, selain näyttää sen paikallisena */}
            {new Date(post.createdAt).toLocaleString("fi-FI", {
              dateStyle: "short",
              timeStyle: "short",
            })}
            {!post.published && " · luonnos"}
          </small>
          {/* React escapoi tekstin, joten sisältö ei voi ajaa skriptejä */}
          {post.content && <p className="content">{post.content}</p>}
          {/* Napit ovat vain käyttöliittymää: API tarkistaa oikeudet */}
          {user && (user.id === post.authorId || user.role === "ADMIN") && (
            <div>
              <button onClick={() => onTogglePublished(post)}>
                {post.published ? "Piilota" : "Julkaise"}
              </button>{" "}
              <button onClick={() => onDelete(post)}>Poista</button>
            </div>
          )}
        </article>
      ))}
    </section>
  );
}
