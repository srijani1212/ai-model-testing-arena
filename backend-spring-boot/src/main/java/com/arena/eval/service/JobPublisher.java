
package com.arena.eval.service;

import lombok.RequiredArgsConstructor;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class JobPublisher {

    private final RabbitTemplate rabbitTemplate;

    @Value("${arena.rabbitmq.exchange}")
    private String exchange;

    @Value("${arena.rabbitmq.routing-key}")
    private String routingKey;

    @Value("${arena.rabbitmq.task-queue}")
    private String taskQueue;

    @Value("${arena.rabbitmq.task-routing-key}")
    private String taskRoutingKey;

    public void publish(String jobId) {
        rabbitTemplate.convertAndSend(exchange, routingKey, jobId);
    }

    public void publishTask(String taskId) {
        rabbitTemplate.convertAndSend(exchange, taskRoutingKey, taskId);
    }
}
