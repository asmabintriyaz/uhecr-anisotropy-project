"""Score many skies on several processor cores. Each worker uses one thread, to stay light on memory."""
import os
from concurrent.futures import ProcessPoolExecutor

import numpy as np

WORKERS = max(1, min(4, (os.cpu_count() or 2) // 2))


def score_all(function, jobs, workers=WORKERS):
    """[function(job) for job in jobs], in order, spread over the workers."""
    for name in ("OMP_NUM_THREADS", "OPENBLAS_NUM_THREADS", "MKL_NUM_THREADS"):
        os.environ[name] = "1"          # read by the workers when they start
    with ProcessPoolExecutor(workers) as pool:
        return np.array(list(pool.map(function, jobs, chunksize=5)))
