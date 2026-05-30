class AskThinkReportError(Exception):
    """Base application error."""


class NotFoundError(AskThinkReportError):
    """Raised when an application resource cannot be found."""
