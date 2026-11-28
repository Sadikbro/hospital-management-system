/**
 * Patient search, registration and profile editing for reception (F-02).
 * @module pages/patients/PatientsPage
 */
import { useState } from 'react';
import { patientApi } from '../../api';
import useLoad from '../../utils/useLoad';
import PageHeader from '../../components/PageHeader';
import Alert from '../../components/Alert';
import EmptyState from '../../components/EmptyState';
import PatientFormModal from './PatientFormModal';
import { ageFrom } from '../../utils/format';

/**
 * @returns {JSX.Element} Patients page.
 */
export default function PatientsPage() {
  const [query, setQuery] = useState('');
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState(undefined);
  const [notice, setNotice] = useState('');
  const { data: patients, error, reload } = useLoad(() => patientApi.search(search), [search]);

  const handleSaved = (saved, isNew) => {
    setEditing(undefined);
    setNotice(isNew ? `Patient registered. Patient ID: ${saved.patientNo}` : `${saved.name} updated.`);
    reload();
  };

  return (
    <>
      <PageHeader title="Patients" subtitle="Search, register and update patient records">
        <button type="button" className="btn btn-primary" onClick={() => setEditing(null)}>+ Register patient</button>
      </PageHeader>
      <Alert type="success" onClose={() => setNotice('')}>{notice}</Alert>
      <Alert type="error">{error}</Alert>
      <form className="toolbar" onSubmit={(e) => { e.preventDefault(); setSearch(query); }}>
        <input aria-label="Search patients" placeholder="Search by name, phone or Patient ID" value={query} onChange={(e) => setQuery(e.target.value)} />
        <button type="submit" className="btn">Search</button>
      </form>
      <div className="card no-pad">
        {patients && patients.length === 0 && <EmptyState>No patients found.</EmptyState>}
        {patients && patients.length > 0 && (
          <table className="table">
            <thead>
              <tr>
                <th>Patient ID</th>
                <th>Name</th>
                <th>Age / Gender</th>
                <th>Phone</th>
                <th>Blood</th>
                <th>Allergies</th>
                <th aria-label="Actions" />
              </tr>
            </thead>
            <tbody>
              {patients.map((p) => (
                <tr key={p._id}>
                  <td className="mono">{p.patientNo}</td>
                  <td><strong>{p.name}</strong></td>
                  <td>{`${ageFrom(p.dateOfBirth)} y / ${p.gender}`}</td>
                  <td>{p.phone}</td>
                  <td>{p.bloodGroup || '-'}</td>
                  <td>{p.allergies.length ? <span className="tag-danger">{p.allergies.join(', ')}</span> : 'None'}</td>
                  <td className="right"><button type="button" className="btn btn-small" onClick={() => setEditing(p)}>Edit</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      {editing !== undefined && (
        <PatientFormModal patient={editing} onClose={() => setEditing(undefined)} onSaved={handleSaved} />
      )}
    </>
  );
}
