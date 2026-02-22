'use client';

import { useEffect, useState } from 'react';

interface Message {
    id: string;
    customerName: string;
    messageType: string;
    channel: string;
    scheduledAt: string;
    sentAt: string | null;
    deliveryStatus: string;
    failReason: string | null;
}

const MESSAGE_TYPE_LABELS: Record<string, string> = {
    birthday: '🎂 생일',
    join_30: '📅 가입 30일',
    fortune_remind: '🔮 운세 리마인드',
    promo: '📢 프로모션',
};

const STATUS_BADGES: Record<string, { className: string; label: string }> = {
    pending: { className: 'badge-amber', label: '대기' },
    sent: { className: 'badge-emerald', label: '발송완료' },
    failed: { className: 'badge-rose', label: '실패' },
    cancelled: { className: 'badge-blue', label: '취소' },
};

export default function AdminMessages() {
    const [messages, setMessages] = useState<Message[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchMessages();
    }, []);

    const fetchMessages = async () => {
        try {
            const res = await fetch('/api/admin/messages');
            const data = await res.json();
            setMessages(data.messages);
        } catch {
            console.error('Failed to load messages');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div>
            <div className="admin-header">
                <h1>📨 발송 관리</h1>
                <p>메시지 발송 이력을 확인합니다</p>
            </div>

            <div className="admin-table-wrapper">
                <div className="admin-table-toolbar">
                    <strong>발송 이력</strong>
                    <span style={{ marginLeft: 'auto', fontSize: 13, color: 'var(--text-muted)' }}>
                        총 {messages.length}건
                    </span>
                </div>

                {loading ? (
                    <div style={{ padding: 40 }}><div className="spinner" /></div>
                ) : messages.length === 0 ? (
                    <div style={{ padding: 60, textAlign: 'center', color: 'var(--text-muted)' }}>
                        <div style={{ fontSize: 48, marginBottom: 16 }}>📭</div>
                        <p>발송 이력이 없습니다</p>
                        <p style={{ fontSize: 13, marginTop: 8 }}>대시보드에서 스케줄러를 실행하면 메시지가 생성됩니다</p>
                    </div>
                ) : (
                    <table className="admin-table">
                        <thead>
                            <tr>
                                <th>고객</th>
                                <th>유형</th>
                                <th>채널</th>
                                <th>예약 시간</th>
                                <th>발송 시간</th>
                                <th>상태</th>
                                <th>실패사유</th>
                            </tr>
                        </thead>
                        <tbody>
                            {messages.map(m => {
                                const badge = STATUS_BADGES[m.deliveryStatus] || STATUS_BADGES.pending;
                                return (
                                    <tr key={m.id}>
                                        <td className="name-cell">{m.customerName}</td>
                                        <td>{MESSAGE_TYPE_LABELS[m.messageType] || m.messageType}</td>
                                        <td><span className="badge badge-blue">{m.channel.toUpperCase()}</span></td>
                                        <td style={{ fontSize: 13 }}>{new Date(m.scheduledAt).toLocaleString('ko-KR')}</td>
                                        <td style={{ fontSize: 13 }}>{m.sentAt ? new Date(m.sentAt).toLocaleString('ko-KR') : '-'}</td>
                                        <td><span className={`badge ${badge.className}`}>{badge.label}</span></td>
                                        <td style={{ fontSize: 13, color: 'var(--accent-rose)' }}>{m.failReason || '-'}</td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                )}
            </div>
        </div>
    );
}
