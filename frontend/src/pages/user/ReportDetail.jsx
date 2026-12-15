import { useOutletContext, useParams } from "react-router-dom";
import { ReportDetailContent } from "../PublicReportDetailPage.jsx";

export default function UserReportDetail({ type }) {
  const { id } = useParams();
  const { token } = useOutletContext();

  return (
    <main className="admin-main">
      <div className="public-report-detail-main public-report-detail-main--dashboard">
        <ReportDetailContent
          key={`${type}/${id}`}
          id={id}
          reportType={type}
          token={token}
          backPath={`/warga/${type}`}
          backLabel={type === "aspirasi" ? "Usulan Aspirasi" : "Laporan Pengaduan"}
        />
      </div>
    </main>
  );
}
