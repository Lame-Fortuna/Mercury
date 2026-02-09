import { emailQueue } from "./EmailQueue.js"; // adjust the path

// Pause the queue so no new jobs are processed



async function clearQueue() {
    await emailQueue.pause(true);
console.log("Queue paused");
  await emailQueue.drain();          
  await emailQueue.clean(0, 0, "failed"); 
  await emailQueue.clean(0, 0, "completed"); 
  console.log("Queue has been cleared.");

  
await emailQueue.resume();
console.log("Queue resumed");
}


clearQueue().catch(console.error);
