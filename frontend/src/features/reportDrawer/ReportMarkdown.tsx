import ReactMarkdown from "react-markdown";

type ReportMarkdownProps = {
  markdown: string;
};

export function ReportMarkdown({ markdown }: ReportMarkdownProps) {
  return <ReactMarkdown>{markdown}</ReactMarkdown>;
}
