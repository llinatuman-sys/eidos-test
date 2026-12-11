/* EIDOS result page: "Пройти ще раз" starts the new test instead of the old one */
document.addEventListener("click",function(e){var b=e.target.closest&&e.target.closest(".notionResultBar button");if(!b)return;e.preventDefault();e.stopPropagation();location.href="test.html"},true);
