export function Icon({
	name,
	className = "",
}: {
	name:
		| "sun"
		| "moon"
		| "languages"
		| "arrow"
		| "print"
		| "chevron"
		| "menu"
		| "close";
	className?: string;
}) {
	const paths = {
		sun: (
			<path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0" />
		),
		moon: <path d="M20.8 13A9 9 0 0 1 11 3.2 9 9 0 1 0 20.8 13Z" />,
		languages: (
			<path d="m5 8 6 6M4 14l6-6 2-3M2 5h12M7 2h1M22 22l-5-10-5 10M14 18h6" />
		),
		arrow: <path d="M5 19 19 5M5 5h14v14" />,
		print: (
			<>
				<path d="M7 8V3h10v5M7 16H4V8h16v8h-3M7 13h10v8H7Z" />
				<path d="M16 10h1" />
			</>
		),
		chevron: <path d="m9 5 7 7-7 7" />,
		menu: <path d="M4 7h16M4 12h16M4 17h16" />,
		close: <path d="m6 6 12 12M6 18 18 6" />,
	};
	return (
		<svg
			className={className}
			aria-hidden="true"
			viewBox="0 0 24 24"
			width="20"
			height="20"
			fill="none"
			stroke="currentColor"
			strokeWidth="1.6"
			strokeLinecap="round"
			strokeLinejoin="round"
		>
			{paths[name]}
		</svg>
	);
}
