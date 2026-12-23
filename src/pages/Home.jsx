import { Link } from 'react-router';
import { useSession } from '../components/Session.jsx';

export function Home() {
  const { user } = useSession();
  return (
    <>
      <h1>Hello, {user.name}</h1>
      <div className="actions">
        <button className="action" disabled>New test<small>Coming in the next step</small></button>
        <button className="action" disabled>Past results<small>Coming later</small></button>
        {user.role === 'admin' && <Link className="action" to="/teachers">Teachers<small>Approve or block accounts</small></Link>}
      </div>
    </>
  );
}
