document.addEventListener('DOMContentLoaded', () => {
  const form = document.querySelector('form');
  const captchares = document.querySelector('.captcha');
  const input1 = document.querySelector('.firstinput');
  const statusDiv = document.getElementById('status');
  const verificationDiv = document.getElementById('Verficationstatus');

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const email = input1.value.trim();
    const captchaResponse = grecaptcha.getResponse();

    // Clear previous messages
    statusDiv.innerHTML = '';
    verificationDiv.innerHTML = '';

    // Validate inputs
    if (!email) {
      verificationDiv.innerHTML = 'Please enter email.';
      return;
    }
    if (!captchaResponse) {
      verificationDiv.innerHTML = 'Please complete the captcha.';
      return;
    }

    try {
      const response = await fetch('/validate-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ uname: email, captchaResponse })
      });
      const data = await response.json();

      if (data.captchaValid === false) {
        statusDiv.innerHTML = data.message;
        verificationDiv.innerHTML = 'Captcha validation failed.';
        return;
      }

      // Display email validation results
      const result = data.validationResult || data;
      verificationDiv.innerHTML = `
        Email: ${result.email || 'N/A'}<br>
        Is Spam: ${result.is_spam !== undefined ? result.is_spam : 'N/A'}<br>
        Spam Probability: ${result.spam_probability !== undefined ? result.spam_probability : 'N/A'}<br>
        Trust Score: ${result.trust_score !== undefined ? result.trust_score : 'N/A'}<br>
        Domain Age (days): ${result.domain_age_days !== undefined ? result.domain_age_days : 'N/A'}<br>
        MX Exists: ${result.mx_exists !== undefined ? result.mx_exists : 'N/A'}<br>
        A Record: ${result.a_record !== undefined ? result.a_record : 'N/A'}<br>
        SPF: ${result.spf !== undefined ? result.spf : 'N/A'}<br>
        DMARC: ${result.dmarc !== undefined ? result.dmarc : 'N/A'}<br>
        Mailbox Exists: ${result.mailbox_exists !== undefined ? result.mailbox_exists : 'N/A'}<br>
        Verifalia Status: ${result.verifalia_status ? JSON.stringify(result.verifalia_status) : 'N/A'}<br>
        Reasons: ${result.reasons ? result.reasons.join(', ') : 'N/A'}
      `;
      document.getElementById('captcha').innerHTML = 'You are a human<br>';

      statusDiv.innerHTML = 'Email validation completed successfully.';
    } catch (error) {
      console.error('Error:', error);
      verificationDiv.innerHTML = 'Error validating email.';
      statusDiv.innerHTML = 'Error validating captcha.';
    }
  });
});
