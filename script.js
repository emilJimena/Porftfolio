// Network Background Animation
const canvas = document.getElementById('networkCanvas');
const heroSection = document.getElementById('hero');
if (canvas) {
    const ctx = canvas.getContext('2d');
    let canvasWidth = 0;
    let canvasHeight = 0;
    let constellationLinks = [];
    let mouseX = 0;
    let mouseY = 0;
    let isHoveringCanvas = false;
    let hasMouseInteracted = false;
    
    function resizeCanvas() {
        const rect = canvas.getBoundingClientRect();
        const dpr = window.devicePixelRatio || 1;

        canvasWidth = rect.width;
        canvasHeight = rect.height;
        canvas.width = Math.round(canvasWidth * dpr);
        canvas.height = Math.round(canvasHeight * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        particles.forEach((particle) => {
            particle.x = Math.max(0, Math.min(canvasWidth, particle.x));
            particle.y = Math.max(0, Math.min(canvasHeight, particle.y));
        });
    }

    function updateMousePosition(e) {
        const rect = canvas.getBoundingClientRect();
        mouseX = e.clientX - rect.left;
        mouseY = e.clientY - rect.top;
        isHoveringCanvas = true;
        hasMouseInteracted = true;
    }

    // Particle system for network animation
    const particles = [];
    const particleCount = 280;
    
    class Particle {
        constructor() {
            // Distribute particles across the full width of the screen
            this.x = Math.random() * canvasWidth;
            this.y = Math.random() * canvasHeight;
            this.vx = (Math.random() - 0.5) * 0.5;
            this.vy = (Math.random() - 0.5) * 0.5;
            this.size = Math.random() * 0.8 + 0.3;
            
            const colorRoll = Math.random();
            if (colorRoll < 0.12) {
                this.starColor = 'rgba(255, 120, 120, 0.42)';
                this.glowColor = 'rgba(255, 120, 120, 0.2)';
            } else if (colorRoll < 0.34) {
                this.starColor = 'rgba(150, 245, 255, 0.38)';
                this.glowColor = 'rgba(150, 245, 255, 0.2)';
            } else {
                this.starColor = 'rgba(170, 220, 255, 0.3)';
                this.glowColor = 'rgba(135, 206, 235, 0.18)';
            }
        }
        
        update() {
            this.x += this.vx;
            this.y += this.vy;
            
            if (this.x < 0 || this.x > canvasWidth) this.vx *= -1;
            if (this.y < 0 || this.y > canvasHeight) this.vy *= -1;
            
            this.x = Math.max(0, Math.min(canvasWidth, this.x));
            this.y = Math.max(0, Math.min(canvasHeight, this.y));
        }
        
        draw() {
            ctx.fillStyle = this.starColor;
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
            ctx.fill();
        }
    }
    
    resizeCanvas();
    mouseX = canvasWidth / 2;
    mouseY = canvasHeight / 2;

    // Initialize particles after the canvas has real dimensions
    for (let i = 0; i < particleCount; i++) {
        particles.push(new Particle());
    }

    window.addEventListener('resize', () => {
        resizeCanvas();
        rebuildConstellation();
    });
    const hoverTarget = heroSection || canvas;
    hoverTarget.addEventListener('mousemove', updateMousePosition);
    hoverTarget.addEventListener('mouseleave', () => {
        isHoveringCanvas = false;
    });
    
    function rebuildConstellation() {
        const linkKeys = new Set();
        const nextLinks = [];
        const maxLinkDistance = 220;

        for (let i = 0; i < particles.length; i++) {
            const particle = particles[i];
            const candidates = [];

            for (let j = 0; j < particles.length; j++) {
                if (i === j) {
                    continue;
                }

                const otherParticle = particles[j];
                const dx = particle.x - otherParticle.x;
                const dy = particle.y - otherParticle.y;
                const distance = Math.sqrt(dx * dx + dy * dy);

                if (distance <= maxLinkDistance) {
                    candidates.push({ idx: j, distance });
                }
            }

            candidates.sort((a, b) => a.distance - b.distance);
            const localPool = candidates.slice(0, 10);
            const connectionCount = Math.random() < 0.3 ? 4 : Math.random() < 0.75 ? 3 : 2;

            for (let connectionIndex = 0; connectionIndex < connectionCount && localPool.length > 0; connectionIndex++) {
                const randomPoolIndex = Math.floor(Math.random() * localPool.length);
                const connection = localPool.splice(randomPoolIndex, 1)[0];
                const key = [i, connection.idx].sort((a, b) => a - b).join(':');

                if (linkKeys.has(key)) {
                    continue;
                }

                linkKeys.add(key);
                nextLinks.push({
                    from: i,
                    to: connection.idx
                });
            }
        }

        constellationLinks = nextLinks;
    }

    function maintainConstellationLinks() {
        const disconnectDistance = 215;
        const connectDistance = 160;
        const maxConnectionsPerParticle = 4;

        constellationLinks = constellationLinks.filter((link) => {
            const fromParticle = particles[link.from];
            const toParticle = particles[link.to];

            if (!fromParticle || !toParticle) {
                return false;
            }

            const dx = fromParticle.x - toParticle.x;
            const dy = fromParticle.y - toParticle.y;
            const distance = Math.sqrt(dx * dx + dy * dy);

            return distance <= disconnectDistance;
        });

        const linkKeys = new Set(
            constellationLinks.map((link) => [link.from, link.to].sort((a, b) => a - b).join(':'))
        );
        const connectionCounts = new Array(particles.length).fill(0);

        for (let i = 0; i < constellationLinks.length; i++) {
            connectionCounts[constellationLinks[i].from] += 1;
            connectionCounts[constellationLinks[i].to] += 1;
        }

        for (let i = 0; i < particles.length; i++) {
            if (connectionCounts[i] >= maxConnectionsPerParticle) {
                continue;
            }

            const nearbyCandidates = [];

            for (let j = 0; j < particles.length; j++) {
                if (i === j || connectionCounts[j] >= maxConnectionsPerParticle) {
                    continue;
                }

                const key = [i, j].sort((a, b) => a - b).join(':');
                if (linkKeys.has(key)) {
                    continue;
                }

                const dx = particles[i].x - particles[j].x;
                const dy = particles[i].y - particles[j].y;
                const distance = Math.sqrt(dx * dx + dy * dy);

                if (distance <= connectDistance) {
                    nearbyCandidates.push({ idx: j, distance, key });
                }
            }

            nearbyCandidates.sort((a, b) => a.distance - b.distance);

            for (let j = 0; j < nearbyCandidates.length; j++) {
                const candidate = nearbyCandidates[j];

                if (connectionCounts[i] >= maxConnectionsPerParticle || connectionCounts[candidate.idx] >= maxConnectionsPerParticle) {
                    continue;
                }

                if (linkKeys.has(candidate.key)) {
                    continue;
                }

                constellationLinks.push({
                    from: i,
                    to: candidate.idx
                });
                linkKeys.add(candidate.key);
                connectionCounts[i] += 1;
                connectionCounts[candidate.idx] += 1;
            }
        }
    }
    
    function drawLines() {
        const useCenterIdleState = !hasMouseInteracted;
        const revealX = useCenterIdleState ? canvasWidth / 2 : mouseX;
        const revealY = useCenterIdleState ? canvasHeight / 2 : mouseY;
        const revealDistance = isHoveringCanvas ? 290 : 240;
        const dotRevealDistance = isHoveringCanvas ? 620 : 520;

        for (let i = 0; i < constellationLinks.length; i++) {
            const link = constellationLinks[i];
            const fromParticle = particles[link.from];
            const toParticle = particles[link.to];
            const dx = fromParticle.x - toParticle.x;
            const dy = fromParticle.y - toParticle.y;
            const distance = Math.sqrt(dx * dx + dy * dy);
            const fromRevealDistance = Math.sqrt((fromParticle.x - revealX) * (fromParticle.x - revealX) + (fromParticle.y - revealY) * (fromParticle.y - revealY));
            const toRevealDistance = Math.sqrt((toParticle.x - revealX) * (toParticle.x - revealX) + (toParticle.y - revealY) * (toParticle.y - revealY));
            if (distance > 220 || (fromRevealDistance > revealDistance && toRevealDistance > revealDistance)) {
                continue;
            }

            ctx.strokeStyle = `rgba(195, 240, 255, ${Math.max(0.18, 0.62 - distance / 500)})`;
            ctx.lineWidth = 1.25;
            ctx.beginPath();
            ctx.moveTo(fromParticle.x, fromParticle.y);
            ctx.lineTo(toParticle.x, toParticle.y);
            ctx.stroke();
        }

        for (let i = 0; i < particles.length; i++) {
            const particle = particles[i];
            const particleRevealDistance = Math.sqrt((particle.x - revealX) * (particle.x - revealX) + (particle.y - revealY) * (particle.y - revealY));

            if (particleRevealDistance > dotRevealDistance) {
                continue;
            }

            ctx.fillStyle = particle.starColor;
            ctx.shadowBlur = 8;
            ctx.shadowColor = particle.glowColor;
            ctx.beginPath();
            ctx.arc(particle.x, particle.y, 1.95, 0, Math.PI * 2);
            ctx.fill();
        }

        ctx.shadowBlur = 0;

        if (!isHoveringCanvas) {
            return;
        }

        const hoverConnectionDistance = 240;
        const particlesWithDistance = [];

        for (let i = 0; i < particles.length; i++) {
            const dx = particles[i].x - mouseX;
            const dy = particles[i].y - mouseY;
            const distance = Math.sqrt(dx * dx + dy * dy);

            if (distance < hoverConnectionDistance) {
                particlesWithDistance.push({ idx: i, distance });
            }
        }

        particlesWithDistance.sort((a, b) => a.distance - b.distance);
        const nearestParticles = particlesWithDistance.slice(0, 4);

        for (let i = 0; i < nearestParticles.length; i++) {
            const particle = particles[nearestParticles[i].idx];
            const lineOpacity = Math.max(0.18, 0.5 - nearestParticles[i].distance / 420);

            ctx.strokeStyle = `rgba(195, 240, 255, ${Math.max(0.28, lineOpacity + 0.12)})`;
            ctx.lineWidth = 1.3;
            ctx.beginPath();
            ctx.moveTo(particle.x, particle.y);
            ctx.lineTo(mouseX, mouseY);
            ctx.stroke();
        }

        ctx.fillStyle = `rgba(135, 206, 235, 0.45)`;
        ctx.beginPath();
        ctx.arc(mouseX, mouseY, 2.2, 0, Math.PI * 2);
        ctx.fill();
    }
    
    function animate() {
        ctx.clearRect(0, 0, canvasWidth, canvasHeight);
        
        particles.forEach(particle => {
            particle.update();
            particle.draw();
        });

        maintainConstellationLinks();
        drawLines();
        requestAnimationFrame(animate);
    }
    
    rebuildConstellation();
    animate();
}

// Navigation Active Link
const navLinks = document.querySelectorAll('.nav-link');
const sections = document.querySelectorAll('section');

function updateActiveLink() {
    let current = '';
    sections.forEach(section => {
        const sectionTop = section.offsetTop;
        const sectionHeight = section.clientHeight;
        if (window.pageYOffset >= sectionTop - 200) {
            current = section.getAttribute('id');
        }
    });

    navLinks.forEach(link => {
        link.classList.remove('active');
        if (link.getAttribute('href').slice(1) === current) {
            link.classList.add('active');
        }
    });
}

window.addEventListener('scroll', updateActiveLink);
updateActiveLink(); // Initial call

// Smooth Scroll for Navigation Links
navLinks.forEach(link => {
    link.addEventListener('click', (e) => {
        e.preventDefault();
        const targetId = link.getAttribute('href').slice(1);
        const targetSection = document.getElementById(targetId);
        if (targetSection) {
            targetSection.scrollIntoView({ behavior: 'smooth' });
        }
    });
});

// Contact Form Handling
const contactForm = document.getElementById('contactForm');
if (contactForm) {
    contactForm.addEventListener('submit', (e) => {
        e.preventDefault();

        // Get form values
        const inputs = contactForm.querySelectorAll('input, textarea');
        const name = inputs[0].value;
        const email = inputs[1].value;
        const message = inputs[2].value;

        // Simple validation
        if (name.trim() && email.trim() && message.trim()) {
            // Create success message
            const successMessage = document.createElement('div');
            successMessage.className = 'success-message';
            successMessage.textContent = 'Thank you! Your message has been sent successfully.';
            successMessage.style.cssText = `
                position: fixed;
                top: 80px;
                right: 20px;
                background: linear-gradient(135deg, #5555ff, #ff4444);
                color: white;
                padding: 15px 25px;
                border-radius: 4px;
                box-shadow: 0 10px 30px rgba(0, 0, 0, 0.3);
                z-index: 10000;
                animation: slideInMsg 0.3s ease-out;
            `;

            document.body.appendChild(successMessage);

            // Remove message after 4 seconds
            setTimeout(() => {
                successMessage.style.animation = 'slideOutMsg 0.3s ease-out';
                setTimeout(() => successMessage.remove(), 300);
            }, 4000);

            // Reset form
            contactForm.reset();

            console.log('Form submitted:', { name, email, message });
        } else {
            alert('Please fill in all fields');
        }
    });
}

// Add animations to elements as they come into view
const observerOptions = {
    threshold: 0.1,
    rootMargin: '0px 0px -100px 0px'
};

const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            entry.target.style.opacity = '1';
            observer.unobserve(entry.target);
        }
    });
}, observerOptions);

// Observe project items
document.querySelectorAll('.project-item, .skill-card').forEach(element => {
    element.style.opacity = '0';
    element.style.transition = 'opacity 0.6s ease-out';
    observer.observe(element);
});

// Add keyframe animations
const style = document.createElement('style');
style.textContent = `
    @keyframes slideInMsg {
        from {
            transform: translateX(400px);
            opacity: 0;
        }
        to {
            transform: translateX(0);
            opacity: 1;
        }
    }

    @keyframes slideOutMsg {
        from {
            transform: translateX(0);
            opacity: 1;
        }
        to {
            transform: translateX(400px);
            opacity: 0;
        }
    }
`;
document.head.appendChild(style);

console.log('Portfolio loaded successfully!');
