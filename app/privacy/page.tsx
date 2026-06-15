import Link from "next/link";

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-gray-50 py-10 px-4">
      <div className="max-w-2xl mx-auto bg-white rounded-2xl border border-gray-200 shadow-sm p-6 sm:p-8">
        <div className="flex flex-col items-center text-center mb-6">
          <img src="/dengo-gold.png" alt="Logo" className="h-10 w-auto mb-2" />
          <img src="/dengo-wording.png" alt="Dengo" className="h-5 w-auto mb-3" />
          <h1 className="text-xl md:text-2xl font-bold text-gray-900">隱私權保護聲明</h1>
        </div>

        <div className="space-y-6 text-sm text-gray-600 leading-relaxed">
          <section>
            <h2 className="text-base font-semibold text-gray-900 mb-1.5">一、蒐集之資料</h2>
            <p>本系統為義診志工服務管理之用，會蒐集志工的基本資料（姓名、暱稱、聯絡方式、護照與簽證資訊）、報名與航班資料、住宿與分組安排，以及服務對象的看診歷程資料。</p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-gray-900 mb-1.5">二、資料使用目的</h2>
            <p>所蒐集之資料僅用於義診活動的籌備、聯繫、行程安排、住宿分組、機場接送、服務品質確保與安全追蹤，不會用於上述目的以外之用途。</p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-gray-900 mb-1.5">三、資料保護與揭露</h2>
            <p>本系統採權限控管，僅經授權之主辦單位與相關工作夥伴得依職務需要存取對應資料。除法律另有規定或取得當事人同意外，不會向第三方揭露。</p>
            <p className="mt-2">本網站主機均設有防火牆、防毒系統等相關的各項資訊安全設備及必要的安全防護措施，加以保護網站及您的個人資料。對個人資料採用嚴格的保護措施，只由經過授權的人員才能接觸您的個人資料，相關處理人員皆簽有保密切結書等書面約定，如有違反保密義務者，將會受到相關的法律處分。</p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-gray-900 mb-1.5">四、當事人權利</h2>
            <p>您可隨時登入系統查詢、更正本人之個人資料；如需刪除或對資料處理有疑義，請與主辦單位聯繫。</p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-gray-900 mb-1.5">五、網站安全政策</h2>
            <p>為確保服務持續且安全地提供給所有使用者，本網站提供了以下的安全保護措施：</p>
            <ul className="list-disc pl-5 space-y-1 mt-1.5">
              <li>裝設防火牆設備，限制特定通訊埠的連結，防止非法入侵，以避免網站遭到非法使用，保障使用者的權益。</li>
              <li>使用網路入侵偵測系統，監控網路流量，並對有惡意企圖的行為進行阻隔。</li>
              <li>裝設掃毒軟體，提供使用者安全的網頁瀏覽環境。</li>
              <li>利用弱點偵測軟體，不定期針對網路系統弱點掃描，並予以補強修正。</li>
              <li>不定期模擬駭客攻擊，演練發生資訊安全事件時的系統回復程序，提供網站的持續營運。</li>
              <li>定期進行備份作業。</li>
              <li>定時依相關作業系統廠商或應用程式廠商的安全維護通知，更新適當的修補程式（PATCH）。</li>
            </ul>
          </section>

          {/* 警語 */}
          <div className="rounded-xl p-4" style={{ backgroundColor: "#FAF5EC", border: "1px solid #C0A163" }}>
            <p className="font-medium" style={{ color: "#A8894E" }}>
              本系統含有服務對象的看診歷程資料，以供確保服務品質和安全追蹤，請參與夥伴謹慎使用。
            </p>
          </div>
        </div>

        <p className="text-center mt-8">
          <Link href="/login" className="text-sm hover:underline" style={{ color: "#C0A163" }}>← 返回登入</Link>
        </p>
      </div>
    </div>
  );
}
