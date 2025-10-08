require("dotenv").config();
const express = require("express");
const path = require("path")

// to handle file upload
const multer = require("multer")
const fs = require("fs")

const{GoogleGenerativeAI} = require("@google/generative-ai")
const app = express()

const uploads = multer({dest: "uploads/"});
if(!process.env.GEMINI_API_KEY){
    console.error("Yo! Error env file is missing the Api Key Ena :) ")
    process.exit(1);
}

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);



app.use(express.urlencoded({extended :true}));
app.use(express.json());
app.use(express.static(path.join(__dirname,"public")));


// creating APi thats gonna handle the req comming in 
app.post("/get", uploads.single("file") , async(req , res)=>{
    const userInput = req.body.msg;
    const file = req.file;
    try{
        const model = genAI.getGenerativeModel({model: "gemini-2.5-flash"});

        // get the prompt of the user into an array check !!
        let prompt = [userInput];

        // why this if block! if the suer sent file . cause user may always did not give file right ! 
        if(file){
            // read uploaded file using the file system 
            const fileData = fs.readFileSync(file.path);
            const image = {
                inlineData:{
                    data : fileData.toString("base64"),
                    // mime type mean multiple + internet mail extension ! it represents the type of data being transformed 
                    mimeType:file.mimetype,
                },
            };
            prompt.push(image);//if no image we will just work with text . 
        }
        const response = await model.generateContent(prompt);
        res.send(response.response.text());

    }catch(error){
        console.error("Error Generating response ", error);
        res.status(error.status || 500 ).send("An Error occurred while generating your response dude ! ");
    }finally{
        if(file){
            fs.unlinkSync(file.path);        
        }
    }
});

const PORT = process.env.PORT || 3000 

app.listen(PORT , ()=>{
    console.log(`Server running at http://localhost:${PORT}`);
})

// main code ends here :) 
