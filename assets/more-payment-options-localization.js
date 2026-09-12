const georgianLocale = document.documentElement.lang.toLowerCase().startsWith('ka');
const georgianPaymentOptionsLabel = 'გადახდის სხვა მეთოდები';

function localizeMorePaymentOptions() {
  document.querySelectorAll('more-payment-options-link a').forEach((link) => {
    if (!georgianLocale || link.textContent.trim() === georgianPaymentOptionsLabel) return;

    link.textContent = georgianPaymentOptionsLabel;
    link.setAttribute('aria-label', georgianPaymentOptionsLabel);
  });
}

if (georgianLocale) {
  localizeMorePaymentOptions();

  new MutationObserver(localizeMorePaymentOptions).observe(document.documentElement, {
    childList: true,
    subtree: true,
  });
}
