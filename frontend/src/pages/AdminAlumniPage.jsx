import { Link, useParams } from 'react-router-dom';
import ProfileView from '../components/ProfileView.jsx';

export default function AdminAlumniPage() {
  const { alumniId } = useParams();
  if (!/^[1-9]\d{0,9}$/.test(alumniId)) {
    return (
      <div className="state-block" role="alert">
        <p>That alumni link is not valid.</p>
        <Link to="/admin" className="btn">Back to directory</Link>
      </div>
    );
  }
  return (
    <div>
      <p className="crumb"><Link to="/admin">Alumni directory</Link></p>
      <ProfileView basePath={`/admin/alumni/${alumniId}`} />
    </div>
  );
}
