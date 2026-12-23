package com.devpulse;

import org.junit.jupiter.api.Test;
import org.springframework.ai.chat.client.ChatClient;
import org.springframework.ai.chat.model.ChatModel;
import org.springframework.ai.model.chat.client.autoconfigure.ChatClientAutoConfiguration;
import org.springframework.ai.model.ollama.autoconfigure.OllamaApiAutoConfiguration;
import org.springframework.ai.model.ollama.autoconfigure.OllamaChatAutoConfiguration;
import org.springframework.ai.model.tool.autoconfigure.ToolCallingAutoConfiguration;
import org.springframework.boot.autoconfigure.AutoConfigurations;
import org.springframework.boot.test.context.runner.ApplicationContextRunner;
import static org.assertj.core.api.Assertions.assertThat;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

public class ChatClientConfigTest {
  // The bean must return exactly what the injected builder builds (one build
  // call).
  @Test
  void buildsChatClientFromBuilder() {
    var builder = mock(ChatClient.Builder.class);
    var expected = mock(ChatClient.class);
    when(builder.build()).thenReturn(expected);
    assertSame(expected, new ChatClientConfig().chatClient(builder));
    verify(builder).build();
  }

  // With the Ollama and ChatClient auto-configurations, the context exposes one
  // ChatClient bean. Bean creation must not contact Ollama (no server needed
  // here).
  @Test
  void contextProvidesChatClientBean() {
    new ApplicationContextRunner()
        .withConfiguration(AutoConfigurations.of(
            OllamaApiAutoConfiguration.class,
            OllamaChatAutoConfiguration.class,
            ToolCallingAutoConfiguration.class,
            ChatClientAutoConfiguration.class))
        .withUserConfiguration(ChatClientConfig.class)
        .withPropertyValues(
            "spring.ai.ollama.base-url=http://localhost:11434",
            "spring.ai.ollama.chat.model=llama3.2")
        .run(context -> {
          assertThat(context).hasSingleBean(ChatModel.class);
          assertThat(context).hasSingleBean(ChatClient.class);
          assertThat(context.getBean(ChatClient.class)).isNotNull();
        });
  }
}
