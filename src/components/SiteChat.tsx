import { useLocation } from "@tanstack/react-router";
import type { JSX } from "react";
import { ChatWidget } from "@/components/ChatWidget";
import { chatTeasers } from "@/lib/cms/derive";
import { useSiteContent } from "@/lib/cms/queries";

/** The chat widget as configured in the CMS: on or off, avatar, and teasers per page. */
export function SiteChat(): JSX.Element | null {
	const { pathname } = useLocation();
	const content = useSiteContent();
	const { chat } = content.site;
	if (!chat.enabled) return null;
	return (
		<ChatWidget avatar={chat.avatar} teasers={chatTeasers(content, pathname)} />
	);
}
