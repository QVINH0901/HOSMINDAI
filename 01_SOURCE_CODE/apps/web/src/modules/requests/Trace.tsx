import type { RequestDetail } from '../../shared/types'
import { displayModes, labels, statuses, timeVN } from '../../shared/ui'
import { useApp } from '../../app/context'

export function Trace({ detail }: { detail: RequestDetail }) {
  const { tasks, alerts } = useApp()
  const related = tasks.filter((t) => t.request_id === detail.id)
  const explain = (entry: RequestDetail['trace'][number]) => {
    if (entry.gate === 'manager_only')
      return {
        name: 'Ngưỡng phê duyệt',
        description: 'Rủi ro cấp 3 · khóa mọi thao tác tự động',
        kind: 'gate',
      }
    if (entry.gate === 'emergency_default_sop')
      return {
        name: 'SOP khẩn dự phòng',
        description: 'Không tìm thấy SOP · áp dụng quy tắc khẩn cục bộ',
        kind: 'gate',
      }
    switch (entry.tool) {
      case 'screen_emergency':
        return {
          name: 'Agent 1 · Bộ lọc khẩn cấp',
          description: 'Chạy trước bộ phân loại AI',
          kind: 'filter',
        }
      case 'catalog':
        return {
          name: 'Agent 1 · Danh mục nút',
          description: entry.observed?.length
            ? `Nhãn từ quy tắc: ${entry.observed.map((x) => labels[x] || x).join(', ')}`
            : 'Không có nhãn trùng từ khóa',
          kind: 'catalog',
        }
      case 'classify_masked':
        return {
          name: 'Agent 1 · Phân loại sau bước lọc thông tin',
          description: `${displayModes[entry.outcome || ''] || entry.outcome || 'Dự phòng'} · không gửi ảnh hộ chiếu`,
          kind: 'llm',
        }
      case 'lookup_sop':
        return {
          name: 'Agent 2 · Tra SOP',
          description: `${labels[entry.category || ''] || entry.category} · SLA ${entry.minutes} phút`,
          kind: 'sop',
        }
      case 'lookup_shift':
        return {
          name: 'Agent 2 · Tra ca trực',
          description: entry.found ? 'Có nhân viên đang trực' : 'Không có nhân viên phù hợp đang trực',
          kind: 'staff',
        }
      case 'propose_task':
        return {
          name: 'Agent 2 · Đề xuất giao việc',
          description: `${labels[entry.category || ''] || entry.category} · ${entry.status === 'manager_review' ? 'chờ quản lý' : 'chờ lễ tân'}`,
          kind: 'task',
        }
      default:
        return {
          name: 'Agent 3 · Giám sát SLA',
          description: 'Theo dõi hạn, nhắc ca trực và chuyển cấp khi trễ.',
          kind: 'monitor',
        }
    }
  }
  return (
    <div className="reactSteps">
      {detail.trace.map((entry, i) => {
        const step = explain(entry)
        return (
          <div className={`reactStep ${step.kind}`} key={`${i}-${step.name}`}>
            <span className="reactIndex">{String(i + 1).padStart(2, '0')}</span>
            <span className="reactDot" />
            <div>
              <b>{step.name}</b>
              <small>{step.description}</small>
            </div>
            <span className="agentName">
              {entry.tool?.startsWith('lookup') || entry.tool === 'propose_task'
                ? 'AGENT 2'
                : entry.gate
                  ? 'GUARDRAIL'
                  : entry.tool === 'watch_sla'
                    ? 'AGENT 3'
                    : 'AGENT 1'}
            </span>
          </div>
        )
      })}
      <div className="reactStep monitor">
        <span className="reactIndex">{String(detail.trace.length + 1).padStart(2, '0')}</span>
        <span className="reactDot" />
        <div>
          <b>Agent 3 · Theo dõi trạng thái</b>
          {related.map((t) => {
            const events = alerts.filter(
              (a) => a.subject === t.id && ['sla_warning', 'sla_overdue'].includes(a.kind),
            )
            return (
              <small key={t.id}>
                {labels[t.category]} · {statuses[t.status]} · Hạn {timeVN(t.due_at)}
                {events.map((a) => (
                  <span key={a.id}>
                    {' '}
                    · {a.kind === 'sla_warning' ? 'Nhắc ca trực' : 'Báo quản lý'} lúc {timeVN(a.at)}
                  </span>
                ))}
                {t.verified_at && ` · Đã xác nhận ${timeVN(t.verified_at)}`}
              </small>
            )
          })}
        </div>
        <span className="agentName">AGENT 3</span>
      </div>
    </div>
  )
}
