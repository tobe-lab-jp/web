/* ============================================================
   HTMLへの自動描画処理
   ============================================================ */
document.addEventListener('DOMContentLoaded', () => {
  const supportContainer = document.getElementById("sponsor-list-support");
  const sponsorshipContainer = document.getElementById("sponsor-list-sponsorship");

  if (!supportContainer || !sponsorshipContainer) return;

  let supportHTML = "";
  let sponsorshipHTML = "";

  SPONSORS.forEach(sponsor => {
    // 日英対応のテキスト（HTMLタグの改行を含む）
    const textJa = `${sponsor.role.ja}<br>${sponsor.name.ja}`;
    const textEn = `${sponsor.role.en}<br>${sponsor.name.en}`;

    const html = `
      <div class="sponsor-item">
        <${sponsor.url ? `a href="${sponsor.url}" target="_blank" rel="noopener noreferrer"` : "div"} class="sponsor-logo">
          <img src="${sponsor.image}" alt="${sponsor.name.ja}">
        </${sponsor.url ? "a" : "div"}>
        <p class="sponsor-name" data-ja="${textJa}" data-en="${textEn}">
          ${textJa}
        </p>
      </div>
    `;

    if (sponsor.tier === "support") {
      supportHTML += html;
    } else if (sponsor.tier === "sponsorship") {
      sponsorshipHTML += html;
    }
  });

  // 画面の指定枠にHTMLを流し込む
  supportContainer.innerHTML = supportHTML;
  sponsorshipContainer.innerHTML = sponsorshipHTML;
});
