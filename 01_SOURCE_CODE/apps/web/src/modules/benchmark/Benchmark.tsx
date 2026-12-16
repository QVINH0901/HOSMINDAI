import { useRef, useState } from 'react'
import {
  ArrowDownToLine,
  ArrowUpRight,
  BarChart3,
  Check,
  ChevronDown,
  CircleHelp,
  Clock3,
  Database,
  FileJson2,
  ImageUp,
  Info,
  Play,
  RefreshCw,
  ShieldAlert,
  Upload,
  X,
} from 'lucide-react'
import { useApp } from '../../app/context'
import { apiBaseUrl } from '../../shared/api'
import type { Kind, Report } from '../../shared/types'
import { ErrorNote, labels, Spinner, useAction } from '../../shared/ui'
function Ratio({ value, name, color = 'teal' }: { value: number; name: string; color?: string }) {
  return (
    <div className="ratioRow">
      <div>
        <span>{name}</span>
        <b>{Math.round(value * 100)}%</b>
      </div>
      <div className="ratioTrack">
        <i className={color} style={{ width: `${Math.max(0, Math.min(value, 1)) * 100}%` }} />
      </div>
    </div>
  )
}
function RunRow({
  run,
  onDownload,
}: {
  run: Report
  onDownload: (r: Report, format: 'json' | 'csv') => void
}) {
  return (
    <article className="benchmarkResult">
      <div className="benchRunHead">
        <div>
          <span className="eyebrow">
            {run.kind === 'mrz' ? 'OCR · HỘ CHIẾU TD3' : 'INTAKE · CÂU YÊU CẦU'}
          </span>
          <h3>{run.kind === 'mrz' ? 'Độ chính xác nhận dạng' : 'Độ chính xác phân loại'}</h3>
        </div>
        <div className="benchRunActions">
          <span className={`badge ${run.source === 'synthetic_demo' ? 'teal' : 'amber'}`}>
            {run.source === 'synthetic_demo' ? 'DỮ LIỆU GIẢ LẬP' : 'CHƯA XÁC MINH'}
          </span>
          <button
            className="iconBtn"
            title="Tải JSON"
            aria-label="Tải JSON"
            onClick={() => onDownload(run, 'json')}
          >
            <FileJson2 size={17} />
          </button>
          <button
            className="iconBtn"
            title="Tải CSV"
            aria-label="Tải CSV"
            onClick={() => onDownload(run, 'csv')}
          >
            <ArrowDownToLine size={17} />
          </button>
        </div>
      </div>
      <div className="benchKpis">
        <div>
          <b>
            {run.summary.correct}
            <span>/{run.summary.total}</span>
          </b>
          <small>đúng toàn bộ</small>
        </div>
        <div>
          <b>
            {(run.summary.accuracy * 100).toFixed(1)}
            <span>%</span>
          </b>
          <small>accuracy</small>
        </div>
        <div>
          <b>
            {run.summary.mean_ms}
            <span> ms</span>
          </b>
          <small>trung bình / mẫu</small>
        </div>
        <div>
          <b>
            {run.summary.p95_ms}
            <span> ms</span>
          </b>
          <small>P95 / mẫu</small>
        </div>
      </div>
      <div className="benchVisual">
        <div>
          <div className="eyebrow">
            {run.kind === 'mrz' ? 'ACCURACY THEO TRƯỜNG' : 'NHẬN ĐỊNH THEO CÂU'}
          </div>
          {run.kind === 'mrz' ? (
            <div className="ratioList">
              {Object.entries(run.summary.field_accuracy || {}).map(([k, v]) => (
                <Ratio
                  key={k}
                  value={v}
                  name={
                    (
                      {
                        full_name: 'Họ tên',
                        passport_number: 'Số hộ chiếu',
                        nationality: 'Quốc tịch',
                        birth_date: 'Ngày sinh',
                        sex: 'Giới tính',
                        expiry_date: 'Ngày hết hạn',
                      } as Record<string, string>
                    )[k] || k
                  }
                />
              ))}
            </div>
          ) : (
            <div className="ratioList">
              {run.rows.slice(0, 6).map((r) => (
                <Ratio
                  key={r.sample}
                  value={r.correct ? 1 : 0}
                  name={`${String(r.sample).padStart(2, '0')} · ${(r.expected || []).map((x) => labels[x] || x).join(' + ') || 'Câu thử'}`}
                  color={r.correct ? 'teal' : 'red'}
                />
              ))}
            </div>
          )}
        </div>
        <div className="benchSideMetric">
          {run.kind === 'mrz' ? (
            <>
              <span className="eyebrow">ĐỌC THÔ CHÍNH XÁC</span>
              <strong>
                {((run.summary.raw_accuracy || 0) * 100).toFixed(1)}
                <small>%</small>
              </strong>
              <span>{run.summary.unreadable} ảnh không đọc được</span>
              <p>Điểm gồm 6 trường trước khi nhân viên sửa.</p>
            </>
          ) : (
            <>
              <span className="eyebrow">PHÁT HIỆN KHẨN CẤP</span>
              <strong>
                {run.summary.emergency_recall == null
                  ? '—'
                  : `${(run.summary.emergency_recall * 100).toFixed(0)}%`}
              </strong>
              <span>Recall trên câu gán nhãn khẩn</span>
              <p>So sánh đúng toàn bộ tập nhãn, không chỉ một nhãn.</p>
            </>
          )}
        </div>
      </div>
      <div className="benchTableScroll">
        <table className="benchTable">
          <thead>
            <tr>
              <th>Mẫu</th>
              <th>Kết quả</th>
              <th>{run.kind === 'mrz' ? 'Các trường cần xem' : 'Nhãn dự đoán'}</th>
              <th>Độ trễ</th>
            </tr>
          </thead>
          <tbody>
            {run.rows.map((r) => (
              <tr key={r.sample}>
                <td>{String(r.sample).padStart(2, '0')}</td>
                <td>
                  <span className={`resultMark ${r.correct ? 'correct' : 'incorrect'}`}>
                    {r.correct ? <Check size={14} /> : <X size={14} />}{' '}
                    {r.correct ? 'Khớp toàn bộ' : 'Sai / cần xem'}
                  </span>
                </td>
                <td>
                  {run.kind === 'mrz'
                    ? Object.entries(r.fields || {})
                        .filter(([, ok]) => !ok)
                        .map(
                          ([key]) =>
                            (
                              ({
                                full_name: 'Họ tên',
                                passport_number: 'Số hộ chiếu',
                                nationality: 'Quốc tịch',
                                birth_date: 'Ngày sinh',
                                sex: 'Giới tính',
                                expiry_date: 'Ngày hết hạn',
                              }) as Record<string, string>
                            )[key] || key,
                        )
                        .join(', ') || '—'
                    : (r.predicted || []).map((x) => labels[x] || x).join(', ') || '—'}
                </td>
                <td>{r.latency_ms} ms</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="benchRunFooter">
        <span>
          <Clock3 size={14} />
          {new Date(run.at).toLocaleString('vi-VN')}
        </span>
        <span>RUN ID · {run.id.slice(0, 10)}</span>
      </div>
    </article>
  )
}

export function Benchmark() {
  const app = useApp(),
    action = useAction(),
    [runs, setRuns] = useState<Report[]>([]),
    [imageFiles, setImageFiles] = useState<File[]>([]),
    [manifest, setManifest] = useState<File | null>(null),
    [customRequests, setCustomRequests] = useState<File | null>(null),
    [confirmed, setConfirmed] = useState(false),
    [mode, setMode] = useState<'demo' | 'upload'>('demo'),
    requestRef = useRef<HTMLInputElement>(null),
    manifestRef = useRef<HTMLInputElement>(null),
    imagesRef = useRef<HTMLInputElement>(null)
  const manager = app.session.role === 'manager'
  async function run(kind: Kind) {
    await action.run(async () => {
      if (!manager) throw Error('Benchmark chỉ dành cho tài khoản quản lý.')
      const result = await app.client.post<Report>(`/benchmarks/demo/{kind}`, { id: kind })
      setRuns((prev) => [result, ...prev.filter((x) => x.id !== result.id)])
      app.toast(`Đã chạy xong benchmark ${kind === 'mrz' ? 'OCR' : 'yêu cầu'}.`)
    })
  }
  async function uploaded(kind: Kind) {
    if (!manager) {
      action.setError('Cần đăng nhập bằng tài khoản quản lý.')
      return
    }
    if (kind === 'requests' && !customRequests) {
      requestRef.current?.click()
      return
    }
    if (kind === 'mrz' && (!manifest || !imageFiles.length)) {
      if (!manifest) manifestRef.current?.click()
      else imagesRef.current?.click()
      return
    }
    if (kind === 'mrz' && !confirmed) {
      action.setError('Xác nhận bạn có quyền sử dụng các ảnh và nhãn MRZ đã chọn.')
      return
    }
    await action.run(async () => {
      let report: Report
      if (kind === 'requests') {
        const samples = JSON.parse(await customRequests!.text())
        report = await app.client.post<Report>('/benchmarks/requests', {
          body: Array.isArray(samples) ? { samples } : samples,
        })
      } else {
        const form = new FormData()
        form.append('manifest', manifest!)
        for (const f of imageFiles) form.append('images', f, f.name)
        form.append('authorized', 'true')
        report = await app.client.post<Report>('/benchmarks/mrz', { body: form })
      }
      setRuns((prev) => [report, ...prev])
      app.toast('Đã chạy xong lượt thử. Kết quả được đánh dấu chưa xác minh.')
    })
  }
  function saveRun(run: Report, format: 'json' | 'csv') {
    void action.run(() =>
      app.client.download(
        '/benchmarks/{run_id}/export',
        { id: run.id, query: { format } },
        `benchmark-${run.kind}-${run.source}.${format}`,
      ),
    )
  }
  const last = runs.length
    ? `Mẫu gần nhất · ${new Date(runs[0].at).toLocaleDateString('vi-VN')}`
    : 'Sẵn sàng khi bạn bắt đầu'
  return (
    <>
      <section className="benchmarkHero">
        <div>
          <span className="eyebrow light">MEASUREMENT · HONEST BY DESIGN</span>
          <h2>
            Đo trước.
            <br />
            <i>Nói sau.</i>
          </h2>
          <p>
            Tách dữ liệu tổng hợp khỏi kết quả khảo sát thật. Mỗi lượt đều có thể tải về và đối chiếu
            lại.
          </p>
          <div className="benchmarkHeroFoot">
            <Database size={15} /> NGUỒN TỔNG HỢP ĐƯỢC GẮN NHÃN
          </div>
        </div>
        <img src="/guest-hotel.jpg" alt="Khu lưu trú thực tế giả lập cho giao diện" />
        <span className="benchmarkImageCaption">HÌNH ẢNH MINH HỌA · MỘC STAY DEMO</span>
      </section>
      <div className="benchTopline">
        <div>
          <span className="eyebrow">BENCHMARK LAB · INTERNAL USE</span>
          <h2>Bảng đo vận hành</h2>
          <p>Chạy benchmark trên bộ mẫu giả lập hoặc tải lên tập đã được phép sử dụng.</p>
        </div>
        <div className="benchToplineStatus">
          <span className="onlineIndicator" />
          {last}
          {manager ? (
            <button
              className="button secondary"
              disabled={action.busy}
              onClick={() =>
                void action.run(() =>
                  app.client.download(
                    '/reports/experiments.csv',
                    {},
                    'hosmind-du-lieu-thu-nghiem-thuc-te.csv',
                  ),
                )
              }
            >
              <ArrowDownToLine size={16} /> Xuất dữ liệu thống kê thử nghiệm (CSV)
            </button>
          ) : null}
        </div>
      </div>
      {!manager ? (
        <div className="globalNotice amber">
          <ShieldAlert size={18} />
          <span>Lượt đo và tải dữ liệu dành cho Quản lý.</span>
        </div>
      ) : null}
      <div className="benchMode">
        <div className="segmented">
          <button className={mode === 'demo' ? 'on' : ''} onClick={() => setMode('demo')}>
            Bộ giả lập <span>SẴN CÓ</span>
          </button>
          <button className={mode === 'upload' ? 'on' : ''} onClick={() => setMode('upload')}>
            Tải bộ dữ liệu riêng
          </button>
        </div>
        <span className="benchPrivacy">
          <ShieldAlert size={14} /> Không tải dữ liệu khách thật lên môi trường demo.
        </span>
      </div>
      {mode === 'demo' ? (
        <div className="benchLaunchGrid">
          <article>
            <span className="benchIcon teal">
              <FileJson2 size={19} />
            </span>
            <span className="eyebrow">SUITE A · 12 MẪU</span>
            <h3>Yêu cầu dịch vụ</h3>
            <p>Câu tiếng Việt, tiếng Anh, yêu cầu gộp và tình huống khẩn cấp.</p>
            <div className="benchLaunchMeta">
              <span>
                <Check size={14} /> Quy tắc & fallback
              </span>
              <span>
                <Check size={14} /> Nhãn thủ công mẫu
              </span>
            </div>
            <button
              className="button primary"
              disabled={!manager || action.busy}
              onClick={() => void run('requests')}
            >
              {action.busy ? <Spinner /> : <Play size={15} />} Chạy bộ mẫu <ArrowUpRight size={15} />
            </button>
          </article>
          <article>
            <span className="benchIcon amber">
              <ImageUp size={19} />
            </span>
            <span className="eyebrow">SUITE B · 03 MẪU</span>
            <h3>Quét vùng hộ chiếu MRZ</h3>
            <p>Ảnh tổng hợp có watermark rõ. Đánh giá đủ sáu trường, không chỉ check digit.</p>
            <div className="benchLaunchMeta">
              <span>
                <Check size={14} /> TD3 synthetic
              </span>
              <span>
                <Check size={14} /> Chấm từng trường
              </span>
            </div>
            <button
              className="button primary"
              disabled={!manager || action.busy}
              onClick={() => void run('mrz')}
            >
              {action.busy ? <Spinner /> : <Play size={15} />} Chạy bộ mẫu <ArrowUpRight size={15} />
            </button>
          </article>
        </div>
      ) : (
        <div className="uploadBenchGrid">
          <article className="uploadSuite">
            <div className="uploadSuiteHead">
              <span className="benchIcon teal">
                <FileJson2 size={18} />
              </span>
              <div>
                <b>Câu yêu cầu đã gán nhãn</b>
                <small>JSON · tối đa 500 câu · gửi đến benchmark nội bộ</small>
              </div>
            </div>
            <input
              ref={requestRef}
              className="visuallyHidden"
              type="file"
              accept=".json,application/json"
              onChange={(e) => setCustomRequests(e.target.files?.[0] || null)}
            />
            {customRequests ? (
              <div className="fileBadge">
                <FileJson2 size={17} />
                <b>{customRequests.name}</b>
                <button aria-label="Bỏ tệp yêu cầu" onClick={() => setCustomRequests(null)}>
                  <X size={15} />
                </button>
              </div>
            ) : null}
            <button
              className="button secondary block"
              disabled={action.busy || !manager}
              onClick={() => (customRequests ? void uploaded('requests') : requestRef.current?.click())}
            >
              {customRequests ? (
                <>
                  <Play size={15} /> Chạy suite JSON
                </>
              ) : (
                <>
                  <Upload size={15} /> Chọn tệp JSON
                </>
              )}
            </button>
          </article>
          <article className="uploadSuite">
            <div className="uploadSuiteHead">
              <span className="benchIcon amber">
                <ImageUp size={18} />
              </span>
              <div>
                <b>Ảnh & ground truth MRZ</b>
                <small>Manifest JSON + 1–100 ảnh JPEG/PNG</small>
              </div>
            </div>
            <div className="manifestDrop">
              {manifest ? (
                <>
                  <FileJson2 size={17} />
                  <span>{manifest.name}</span>
                  <button onClick={() => setManifest(null)} aria-label="Bỏ manifest">
                    <X size={14} />
                  </button>
                </>
              ) : (
                <button onClick={() => manifestRef.current?.click()}>
                  <Upload size={15} /> Chọn manifest
                </button>
              )}
              <input
                ref={manifestRef}
                className="visuallyHidden"
                type="file"
                accept=".json,application/json"
                onChange={(e) => setManifest(e.target.files?.[0] || null)}
              />
            </div>
            <div className="manifestDrop">
              {imageFiles.length ? (
                <>
                  <ImageUp size={17} />
                  <span>{imageFiles.length} ảnh đã chọn</span>
                  <button onClick={() => setImageFiles([])} aria-label="Bỏ ảnh">
                    <X size={14} />
                  </button>
                </>
              ) : (
                <button onClick={() => imagesRef.current?.click()}>
                  <Upload size={15} /> Chọn ảnh
                </button>
              )}
              <input
                ref={imagesRef}
                className="visuallyHidden"
                type="file"
                accept="image/jpeg,image/png"
                multiple
                onChange={(e) => setImageFiles(Array.from(e.target.files || []))}
              />
            </div>
            <label className="permissionCheck">
              <input
                type="checkbox"
                checked={confirmed}
                onChange={(e) => setConfirmed(e.target.checked)}
              />{' '}
              Tôi có quyền xử lý ảnh và nhãn chính xác của các mẫu này.
            </label>
            <button
              className="button secondary block"
              disabled={action.busy || !manager || !manifest || !imageFiles.length}
              onClick={() => void uploaded('mrz')}
            >
              <Play size={15} /> Chạy batch MRZ đã xác nhận
            </button>
          </article>
        </div>
      )}
      <ErrorNote error={action.error} />
      <section className="evidenceBoundary">
        <span className="evidenceIcon">
          <Info size={17} />
        </span>
        <div>
          <b>Chưa phải kết quả pilot</b>
          <p>
            Benchmark tích hợp trong ứng dụng dùng tập mẫu đóng gói sẵn. Để báo cáo số liệu thực tế, chạy
            riêng giao thức đo 50 ảnh, 200 yêu cầu và phỏng vấn khách sạn.
          </p>
          <span>[CHỜ ĐIỀN SỐ LIỆU THỰC TẾ CỦA NHÓM]</span>
        </div>
        <a href={`${apiBaseUrl}/openapi.json`} target="_blank" rel="noreferrer" title="Mở hợp đồng OpenAPI">
          ?
        </a>
      </section>
      {runs.length ? (
        <section className="benchRuns">
          <div className="panelTitle">
            <div>
              <span className="eyebrow">THIS SESSION · {runs.length} LƯỢT</span>
              <h2>Kết quả cần đối chiếu</h2>
              <p>Thời gian đo tính tại máy chạy, có thể thay đổi theo cấu hình.</p>
            </div>
            <button className="button ghost small" onClick={() => setRuns([])}>
              <RefreshCw size={15} /> Xóa lượt xem
            </button>
          </div>
          <div className="benchRunsGrid">
            {runs.map((run) => (
              <RunRow key={run.id} run={run} onDownload={saveRun} />
            ))}
          </div>
        </section>
      ) : (
        <section className="benchFirstRun">
          <span>
            <BarChart3 size={22} />
          </span>
          <b>Chưa có lượt đo</b>
          <small>Chạy bộ tổng hợp để bắt đầu. Chỉ lưu dữ liệu trong phiên làm việc này.</small>
        </section>
      )}
      <details className="benchmarkMethod">
        <summary>
          <CircleHelp size={16} /> Cách đọc chỉ số <ChevronDown size={15} />
        </summary>
        <div>
          <p>
            <b>Accuracy toàn bộ</b> là tỷ lệ câu có tập nhãn chính xác hoàn toàn hoặc ảnh khớp đủ sáu
            trường trước khi nhân viên sửa.
          </p>
          <p>
            <b>Mean</b> là độ trễ trung bình mỗi mẫu. <b>P95</b> là bách phân vị thứ 95 của độ trễ. Lượt
            đầu có thể tính cả nạp mô hình OCR.
          </p>
          <p>
            <b>Dữ liệu tải lên</b> được đánh dấu chưa xác minh. Mã lượt đo không thay thế biên bản đồng
            ý, nhãn đối chiếu độc lập hoặc phỏng vấn.
          </p>
        </div>
      </details>
    </>
  )
}
