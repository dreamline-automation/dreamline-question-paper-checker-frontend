export function AuthLayout({ title, children }) {
  return (
    <div className="auth">
      <header className="brand">
        <img src="/logo.png" alt="" width="480" height="480" />
        <div>
          <p className="academy">Dreamline Achiever Academy</p>
          <p className="tagline">Your Dream, Our Passion</p>
        </div>
      </header>
      <main className="panel">
        <h1>{title}</h1>
        {children}
      </main>
    </div>
  );
}
