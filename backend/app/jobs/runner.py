from collections.abc import Callable
from threading import Lock
from typing import TypeVar


T = TypeVar("T")


class SingleLaneJobRunner:
    def __init__(self) -> None:
        self._lock = Lock()

    def run(self, job: Callable[[], T]) -> T:
        with self._lock:
            return job()
