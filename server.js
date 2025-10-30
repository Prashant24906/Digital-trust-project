const http = require("http");
const fs = require('fs')
const express = require('express');
const path = require('path');
const app = express();
const port = 8080;
const Recaptcha = require('recaptcha-verify');
const { spawn } = require('child_process');

app.use(express.static(path.join(__dirname, 'public')));
app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

app.get('/', (req, res) => {
  res.render('home.ejs');
});
app.listen(port, () => {
  console.log(`Example app listening on port http://localhost:${port}`);
});

app.get('/feature', (req, res) => {
  res.render('feature.ejs');
});

app.get('/information',(req,res)=>{
  res.render('information.ejs')
})

// Verify reCAPTCHA on captcha form submission
const recaptcha = new Recaptcha({
    secret: "6LctOOMrAAAAAKqtTy3hdgqUpVkLPuAizIu9VO54",
    verbose: true
});

// Helper function to promisify recaptcha check
function checkRecaptchaAsync(response) {
    return new Promise((resolve, reject) => {
        recaptcha.checkResponse(response, (error, result) => {
            if (error) {
                reject(error);
            } else {
                resolve(result);
            }
        });
    });
}
app.get('/check', function(req, res){
    // get the user response (from reCAPTCHA)
    var userResponse = req.query['g-recaptcha-response'];
    recaptcha.checkResponse(userResponse, function(error, response){
        if(error){
            // an internal error?
            res.status(400).render('400', {
                message: error.toString()
            });
            return;
        }
        if(response.success){
            console.log("hello")
            // save session.. create user.. save form data.. render page, return json.. etc.
        }else{
            res.status(200).send('the user is a ROBOT :(');
            // show warning, render page, return a json, etc.
        }
    });
});

app.post('/validate-email', async (req, res) => {
    const { uname, captchaResponse } = req.body;
    try {
        // Temporarily disable captcha for testing
        // if (!captchaResponse) {
        //     return res.status(400).json({ message: 'Captcha response is required' });
        // }

        // Check captcha first using promisified function
        // const captchaResult = await checkRecaptchaAsync(captchaResponse);
        // if (!captchaResult.success) {
        //     return res.json({
        //         uname: uname,
        //         captchaValid: false,
        //         message: 'Captcha validation failed - you might be a robot'
        //     });
        // }

        // If captcha is valid, proceed with email validation
        try {
            const username = uname;
            const result = await new Promise((resolve, reject) => {
                const pythonProcess = spawn('python', ['server.py', uname, 'dummy', 'dummy'], { cwd: __dirname });
                let data = '';
                let errorData = '';
                pythonProcess.stdout.on('data', (chunk) => {
                    data += chunk;
                    console.log('Python stdout:', chunk.toString());
                });
                pythonProcess.stderr.on('data', (chunk) => {
                    errorData += chunk;
                    console.log('Python stderr:', chunk.toString());
                });
                pythonProcess.on('close', (code) => {
                    console.log('Python process exit code:', code);
                    console.log('Python data:', data);
                    console.log('Python errorData:', errorData);
                    if (code === 0) {
                        try {
                            const parsed = JSON.parse(data);
                            // Wrap the parsed data in a JSON object for frontend
                            resolve({ validationResult: parsed });
                        } catch (e) {
                            reject(e);
                        }
                    } else {
                        reject(new Error('Python script failed: ' + errorData));
                    }
                });
                pythonProcess.on('error', (err) => {
                    console.log('Python spawn error:', err);
                    reject(err);
                });
            });

            // Send the entire result as JSON to frontend for feature.js to process and append in innerHTML
            res.json({
                uname: username,
                captchaValid: true,
                validationResult: result.validationResult || result
            });
        } catch (emailError) {
            res.status(500).json({ error: 'Email validation failed: ' + emailError.message });
        }
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});


