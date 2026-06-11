"use client";
import { useState, useEffect, useCallback } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
  asker: { name: string };
  answeredBy: { name: string } | null;
  answeredAt: string | null;
}

export default function QAPage() {
  const [items, setItems] = useState<QA[]>([]);
  const [question, setQuestion] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [msg, setMsg] = useState("");

  const load = useCallback(async () => {
    const res = await fetch("/api/qa");
    if (res.ok) setItems(await res.json());
  }, []);

  useEffect(() => { load(); }, [load]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!question.trim()) return;
    setSubmitting(true);
    const res = await fetch("/api/qa", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ question }),
    });
    setSubmitting(false);
    if (res.ok) {
      setQuestion("");
      setMsg("問題已送出，等候管理員回覆");
      load();
    } else {
      setMsg("送出失敗");
    }
  }

  const myItems = items.filter((q): boolean => true);

  return (
    <div className="p-8 max-w-3xl mx-auto">
      <div className="flex items-center gap-3 mb-6">
        <MessageCircle className="w-6 h-6 text-blue-600" />
        <h1 className="text-2xl font-bold text-gray-900">問題與解答</h1>
      </div>

      {/* Submit form */}
      <Card className="mb-8">
        <CardHeader><CardTitle>提交問題</CardTitle></CardHeader>
        <CardContent>
          <form onSubmit={submit} className="space-y-4">
            <Textarea
              rows={3}
              placeholder="請輸入您的問題..."
              value={question}
              onChange={e => setQuestion(e.target.value)}
            />
            <div className="flex items-center gap-4">
              <Button type="submit" disabled={submitting || !question.trim()}>
                {submitting ? "送出中..." : "送出問題"}
              </Button>
              {msg && <p className="text-sm text-gray-600">{msg}</p>}
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Q&A list */}
      <div className="space-y-4">
        {myItems.length === 0 ? (
          <p className="text-center text-gray-400 py-8">尚無問答記錄</p>
        ) : (
          myItems.map(q => (
            <Card key={q.id}>
              <CardContent className="py-4">
                <div className="flex items-start justify-between gap-2 mb-2">
                  <p className="text-sm font-medium text-gray-900">Q: {q.question}</p>
                  <div className="flex gap-1.5 flex-shrink-0">
                    {q.isPublic && <Badge variant="info">公開</Badge>}
                    {q.answer ? <Badge variant="success"><CheckCircle className="w-3 h-3 mr-0.5" />已回覆</Badge> : <Badge variant="warning">待回覆</Badge>}
                  </div>
                </div>
                {q.answer && (
                  <div className="mt-3 pl-4 border-l-2 border-blue-200">
                    <p className="text-sm text-blue-800">A: {q.answer}</p>
                    {q.answeredBy && (
                      <p className="text-xs text-gray-400 mt-1">— {q.answeredBy.name} · {new Date(q.answeredAt!).toLocaleDateString("zh-TW")}</p>
                    )}
                  </div>
                )}
                <p className="text-xs text-gray-400 mt-2">{new Date(q.createdAt).toLocaleDateString("zh-TW")}</p>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
