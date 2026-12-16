const templateCache = new Map();

export async function ensureTemplateMounted(htmlUrl, templateId) {
	if (document.getElementById(templateId)) {
		return templateId;
	}

	if (!templateCache.has(htmlUrl)) {
		const promise = fetch(htmlUrl).then((res) => {
			if (!res.ok) {
				throw new Error(`Failed to load template ${htmlUrl}: ${res.status}`);
			}
			return res.text();
		});
		templateCache.set(htmlUrl, promise);
	}

	const htmlText = await templateCache.get(htmlUrl);
	if (document.getElementById(templateId)) {
		return templateId;
	}

	const holder = document.createElement("div");
	holder.innerHTML = htmlText.trim();
	holder.setAttribute("data-template-for", templateId);
	holder.style.display = "none";
	document.body.appendChild(holder);

	return templateId;
}
