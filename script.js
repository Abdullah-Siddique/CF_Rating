function debounce(func, wait) {
    let timeout;
    return function (...args) {
        clearTimeout(timeout);
        timeout = setTimeout(() => func.apply(this, args), wait);
    };
}

function isCacheValid(timestamp) {
    const oneDayInMs = 24 * 60 * 60 * 1000;
    const now = Date.now();
    return now - timestamp < oneDayInMs;
}

async function fetchProblemsetData() {
    const cacheKey = 'codeforces_problemset';
    const cachedData = localStorage.getItem(cacheKey);

    if (cachedData) {
        const { timestamp, data } = JSON.parse(cachedData);
        if (isCacheValid(timestamp)) {
            return data;
        }
    }

    const response = await fetch('https://codeforces.com/api/problemset.problems');
    const data = await response.json();
    if (data.status === 'OK') {
        localStorage.setItem(cacheKey, JSON.stringify({
            timestamp: Date.now(),
            data: data.result
        }));
        return data.result;
    } else {
        throw new Error(data.comment || 'Failed to fetch problemset');
    }
}

const fetchProblemRating = debounce(async function () {
    const problemIdInput = document.getElementById('problemId').value.trim();
    const resultDiv = document.getElementById('result');
    const loadingDiv = document.getElementById('loading');

    resultDiv.textContent = '';
    loadingDiv.style.display = 'flex';

    if (!problemIdInput.match(/^\d+[A-Z]\d*$/)) {
        resultDiv.textContent = 'Please enter a valid problem ID (e.g., 2139B)';
        resultDiv.style.color = 'red';
        loadingDiv.style.display = 'none';
        return;
    }

    const match = problemIdInput.match(/^(\d+)([A-Z]\d*)$/);
    if (!match) {
        resultDiv.textContent = 'Invalid problem ID format';
        resultDiv.style.color = 'red';
        loadingDiv.style.display = 'none';
        return;
    }
    const contestId = match[1];
    const index = match[2];

    try {
        const data = await fetchProblemsetData();

        const problem = data.problems.find(p => 
            p.contestId === parseInt(contestId) && p.index === index
        );

        if (!problem) {
            resultDiv.textContent = 'Problem not found';
            resultDiv.style.color = 'red';
            loadingDiv.style.display = 'none';
            return;
        }

        if (problem.rating) {
            resultDiv.textContent = `Problem Rating: ${problem.rating}`;
            resultDiv.style.color = 'green';
        } else {
            resultDiv.textContent = 'Rating not available for this problem';
            resultDiv.style.color = 'orange';
        }
    } catch (error) {
        resultDiv.textContent = 'Error fetching data: ' + error.message;
        resultDiv.style.color = 'red';
    } finally {
        loadingDiv.style.display = 'none';
    }
}, 300);