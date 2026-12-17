
package com.arena.eval.config;

import org.springframework.amqp.core.Binding;
import org.springframework.amqp.core.BindingBuilder;
import org.springframework.amqp.core.DirectExchange;
import org.springframework.amqp.core.Queue;
import org.springframework.amqp.core.QueueBuilder;
import org.springframework.amqp.rabbit.annotation.EnableRabbit;
import org.springframework.amqp.rabbit.connection.ConnectionFactory;
import org.springframework.amqp.rabbit.core.RabbitAdmin;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
@EnableRabbit
public class RabbitMQConfig {

    @Value("${arena.rabbitmq.exchange}")
    private String exchangeName;

    @Value("${arena.rabbitmq.queue}")
    private String queueName;

    @Value("${arena.rabbitmq.routing-key}")
    private String routingKey;

    @Value("${arena.rabbitmq.task-queue}")
    private String taskQueueName;

    @Value("${arena.rabbitmq.task-routing-key}")
    private String taskRoutingKey;
    @Bean
    public DirectExchange evaluationExchange() {
        return new DirectExchange(exchangeName, true, false);
    }

    @Bean
    public Queue evaluationQueue() {
        return QueueBuilder.durable(queueName).build();
    }

    @Bean
    public Binding evaluationBinding() {
        return BindingBuilder.bind(evaluationQueue())
                .to(evaluationExchange())
                .with(routingKey);
    }

    @Bean
    public RabbitTemplate rabbitTemplate(
            ConnectionFactory connectionFactory
    ) {
        return new RabbitTemplate(connectionFactory);
    }

    @Bean
    public RabbitAdmin rabbitAdmin(
            ConnectionFactory connectionFactory
    ) {
        return new RabbitAdmin(connectionFactory);
    }
	
	@Bean
public Queue taskQueue() {
    return QueueBuilder.durable(taskQueueName).build();
}

@Bean
public Binding taskBinding() {
    return BindingBuilder.bind(taskQueue())
            .to(evaluationExchange())
            .with(taskRoutingKey);
}
}
