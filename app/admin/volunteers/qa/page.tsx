"use client";
import { useState, useEffect, useCallback } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { MessageCircle, CheckCircle } from "lucide-react";

interface QA {
  id: string;
  question: string;
  answer: string | null;
  isPublic: boolean;
  createdAt: string;
  asker: { name: string; email: string };
  answeredBy: { name: string } | null;
  answeredAt: string | null;
}

export default function AdminQAPage() {
  const [items, setItems] = useState<QA[]>([]);
  const [answering, setAnswering] = useState<string | null>(null);
  const [answerText, setAnswerText] = useState("");
  const [isPublic, setIsPublic] = useState(false);

  const load = useCallback(async () => {
    const res = await fetch("/api/qa?all=1");
    if (res.ok) setItems(await res.json());
  }, []);

  useEffect(() => { load(); }, [load]);

  async function submitAnswer(id: string) {
    await fetch("/api/qa", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, answer: answerText, isPublic }),
    });
    setAnswering(null);
    setAnswerText("");
    setIsPublic(false);
    load();
  }

  const unanswered = items.filter(q => !q.answer);
  const answered = items.filter(q => q.answer);

  return (
    <div className="p-8 max-w-4xl mx-auto">
      <div className="flex items-center gap-3 mb-6">
        <MessageCircle className="w-6 h-6 text-blue-600" />
        <h1 className="text-2xl font-bold text-gray-900">問答管理</h1>
        {unanswered.length > 0 && <Badge variant="warning">{unanswered.length} 待回覆</Badge>}
      </div>

      {unanswered.length > 0 && (
        <div className="mb-8">
          <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-3">待回覆</h2>
          <div className="space-y-3">
            {unanswered.map(q => (
              <Card key={q.id} className="border-amber-200">
                <CardContent className="py-4">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1">
                      <p className="font-medium text-gray-900 text-sm">Q: {q.question}</p>
                      <p className="text-xs text-gray-400 mt-1">{q.asker.name} ({q.asker.email}) · {new Date(q.createdAt).toLocaleDateString("zh-TW")}</p>
                      {answering === q.id && (
                        <div className="mt-3 space-y-2">
                          <Textarea rows={3} value={answerText} onChange={e => setAnswerText(e.target.value)} placeholder="輸入回覆..." />
                          <label className="flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
                            <input type="checkbox" checked={isPublic} onChange={e => setIsPublic(e.target.checked)} className="rounded" />
                            公開此問答給所有志工
                          </label>
                          <div className="flex gap-2">
                            <Button size="sm" onClick={() => submitAnswer(q.id)} disabled={!answerText.trim()}>送出回覆</Button>
                            <Button size="sm" variant="outline" onClick={() => setAnswering(null)}>取消</Button>
                          </div>
                        </div>
                      )}
                    </div>
                    {answering !== q.id && (
                      <Button size="sm" variant="outline" onClick={() => { setAnswering(q.id); setAnswerText(""); setIsPublic(false); }}>回覆</Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}

      <div>
        <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-3">已回覆 ({answered.length})</h2>
        <div className="space-y-3">
          {answered.length === 0 && <p className="text-gray-400 text-sm">無已回覆問答</p>}
          {answered.map(q => (
            <Card key={q.id}>
              <CardContent className="py-4">
                <div className="flex items-start justify-between gap-2 mb-1">
                  <p className="text-sm font-medium text-gray-900">Q: {q.question}</p>
                  <div className="flex gap-1.5 flex-shrink-0">
                    {q.isPublic && <Badge variant="info">公開</Badge>}
                    <Badge variant="success"><CheckCircle className="w-3 h-3 mr-0.5" />已回覆</Badge>
                  </div>
                </div>
                <div className="pl-4 border-l-2 border-blue-200 mt-2">
                  <p className="text-sm text-blue-800">A: {q.answer}</p>
                  {q.answeredBy && <p className="text-xs text-gray-400 mt-0.5">— {q.answeredBy.name}</p>}
                </div>
                <p className="text-xs text-gray-400 mt-2">{q.asker.name} · {new Date(q.createdAt).toLocaleDateString("zh-TW")}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}
