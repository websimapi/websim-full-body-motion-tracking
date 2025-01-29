let detector;
let poses;
let video;
let skeleton;
let lastTime = 0;
let frameCount = 0;

const connections = [
  ['nose', 'left_eye'], ['left_eye', 'left_ear'], ['nose', 'right_eye'],
  ['right_eye', 'right_ear'], ['left_shoulder', 'right_shoulder'],
  ['left_shoulder', 'left_elbow'], ['left_elbow', 'left_wrist'],
  ['right_shoulder', 'right_elbow'], ['right_elbow', 'right_wrist'],
  ['left_shoulder', 'left_hip'], ['right_shoulder', 'right_hip'],
  ['left_hip', 'right_hip'], ['left_hip', 'left_knee'],
  ['left_knee', 'left_ankle'], ['right_hip', 'right_knee'],
  ['right_knee', 'right_ankle']
];

async function init() {
  const detectorConfig = {
    modelType: poseDetection.movenet.modelType.SINGLEPOSE_LIGHTNING
  };
  detector = await poseDetection.createDetector(poseDetection.SupportedModels.MoveNet, detectorConfig);
  
  video = document.getElementById('webcam');
  skeleton = document.getElementById('skeleton');
  
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ video: true });
    video.srcObject = stream;
  } catch (err) {
    console.error('Error accessing webcam:', err);
  }
}

async function detectPose() {
  if (!detector || !video) return;
  
  poses = await detector.estimatePoses(video);
  updateSkeleton(poses[0]);
  updateStats(poses[0]);
  
  frameCount++;
  const now = performance.now();
  if (now - lastTime >= 1000) {
    document.getElementById('fps').textContent = frameCount;
    frameCount = 0;
    lastTime = now;
  }
  
  requestAnimationFrame(detectPose);
}

function updateSkeleton(pose) {
  if (!pose) return;
  
  // Clear previous skeleton
  skeleton.innerHTML = '';
  
  // Draw keypoints
  pose.keypoints.forEach(keypoint => {
    if (keypoint.score > 0.3) {
      const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      circle.setAttribute('cx', keypoint.x);
      circle.setAttribute('cy', keypoint.y);
      circle.setAttribute('class', 'keypoint');
      skeleton.appendChild(circle);
    }
  });
  
  // Draw connections
  connections.forEach(([p1, p2]) => {
    const point1 = pose.keypoints.find(p => p.name === p1);
    const point2 = pose.keypoints.find(p => p.name === p2);
    
    if (point1 && point2 && point1.score > 0.3 && point2.score > 0.3) {
      const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
      line.setAttribute('x1', point1.x);
      line.setAttribute('y1', point1.y);
      line.setAttribute('x2', point2.x);
      line.setAttribute('y2', point2.y);
      line.setAttribute('class', 'skeleton-line');
      skeleton.appendChild(line);
    }
  });
}

function updateStats(pose) {
  if (!pose) return;
  
  const avgConfidence = pose.keypoints.reduce((sum, kp) => sum + kp.score, 0) / pose.keypoints.length;
  document.getElementById('confidence').textContent = `${(avgConfidence * 100).toFixed(1)}%`;
}

document.getElementById('startBtn').addEventListener('click', async () => {
  await init();
  detectPose();
  document.getElementById('startBtn').disabled = true;
});